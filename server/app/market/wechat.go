package market

import (
	"baize/app/common/datasource"
	"baize/app/utils/bCryptPasswordEncoder"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

const defaultWechatMiniAppID = "wxdcdaf250971f22cb"

var wxHTTPClient = &http.Client{Timeout: 8 * time.Second}
var wxTokenCache struct {
	sync.Mutex
	token string
	exp   time.Time
}

func wechatAppID() string {
	if value := strings.TrimSpace(os.Getenv("WECHAT_MINI_APP_ID")); value != "" {
		return value
	}
	return defaultWechatMiniAppID
}

func wechatSecret() string { return strings.TrimSpace(os.Getenv("WECHAT_MINI_APP_SECRET")) }

func wxGet(ctx context.Context, endpoint string, params url.Values, target interface{}) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint+"?"+params.Encode(), nil)
	if err != nil {
		return err
	}
	resp, err := wxHTTPClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("微信接口 HTTP %d", resp.StatusCode)
	}
	return json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(target)
}

type wxAPIError struct {
	ErrCode int    `json:"errcode"`
	ErrMsg  string `json:"errmsg"`
}

func (e wxAPIError) error() error {
	if e.ErrCode != 0 {
		return fmt.Errorf("微信接口错误 %d: %s", e.ErrCode, e.ErrMsg)
	}
	return nil
}

func wechatLogin(c *gin.Context) {
	var input struct {
		Code string `json:"code" binding:"required,max=256"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, "微信登录凭证无效")
		return
	}
	secret := wechatSecret()
	if secret == "" {
		fail(c, "服务端尚未配置微信小程序密钥")
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 8*time.Second)
	defer cancel()
	params := url.Values{"appid": {wechatAppID()}, "secret": {secret}, "js_code": {input.Code}, "grant_type": {"authorization_code"}}
	var result struct {
		OpenID     string `json:"openid"`
		UnionID    string `json:"unionid"`
		SessionKey string `json:"session_key"`
		ErrCode    int    `json:"errcode"`
		ErrMsg     string `json:"errmsg"`
	}
	if err := wxGet(ctx, "https://api.weixin.qq.com/sns/jscode2session", params, &result); err != nil || (wxAPIError{ErrCode: result.ErrCode, ErrMsg: result.ErrMsg}).error() != nil || result.OpenID == "" {
		fail(c, "微信登录失败，请稍后重试")
		return
	}
	id, err := getOrCreateWechatAccount(c, result.OpenID, result.UnionID)
	if err != nil {
		dbError(c)
		return
	}
	token, err := makeToken(id)
	if err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"token": token})
}

func getOrCreateWechatAccount(c *gin.Context, openID, unionID string) (int64, error) {
	db := datasource.GetMasterDb()
	var id int64
	err := db.Get(&id, "SELECT id FROM market_account WHERE wechat_openid=?", openID)
	if err == nil {
		return id, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return 0, err
	}
	nameHash := sha256.Sum256([]byte(openID))
	login := "wx_" + hex.EncodeToString(nameHash[:12])
	randomValue, err := rand.Int(rand.Reader, big.NewInt(1<<62))
	if err != nil {
		return 0, err
	}
	passwordHash := bCryptPasswordEncoder.HashPassword(fmt.Sprintf("%x%s", randomValue, hex.EncodeToString(nameHash[:])))
	tx, err := db.BeginTxx(c.Request.Context(), nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	_, err = tx.Exec("INSERT INTO sys_user(user_name,nick_name,user_type,sex,password,status,del_flag,registration_source,create_by,create_time,update_by,update_time,remark) VALUES(?,?,'00','2',?,'0','0','market','market',NOW(),'market',NOW(),'微信小程序用户')", login, "微信用户"+hex.EncodeToString(nameHash[:4]), passwordHash)
	if err != nil {
		return 0, err
	}
	account, err := tx.Exec("INSERT INTO market_account(login,password_hash,wechat_openid,wechat_unionid) VALUES(?,'',?,NULLIF(?,''))", login, openID, unionID)
	if err != nil {
		// A concurrent wx.login may have created this openid first.
		if existingErr := db.Get(&id, "SELECT id FROM market_account WHERE wechat_openid=?", openID); existingErr == nil {
			return id, nil
		}
		return 0, err
	}
	id, err = account.LastInsertId()
	if err != nil {
		return 0, err
	}
	if err = tx.Commit(); err != nil {
		return 0, err
	}
	return id, nil
}

func wechatAccessToken(ctx context.Context) (string, error) {
	wxTokenCache.Lock()
	defer wxTokenCache.Unlock()
	if wxTokenCache.token != "" && time.Until(wxTokenCache.exp) > time.Minute {
		return wxTokenCache.token, nil
	}
	secret := wechatSecret()
	if secret == "" {
		return "", errors.New("微信小程序密钥未配置")
	}
	params := url.Values{"grant_type": {"client_credential"}, "appid": {wechatAppID()}, "secret": {secret}}
	var result struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
		ErrCode     int    `json:"errcode"`
		ErrMsg      string `json:"errmsg"`
	}
	if err := wxGet(ctx, "https://api.weixin.qq.com/cgi-bin/token", params, &result); err != nil {
		return "", err
	}
	if err := (wxAPIError{ErrCode: result.ErrCode, ErrMsg: result.ErrMsg}).error(); err != nil {
		return "", err
	}
	if result.AccessToken == "" {
		return "", errors.New("微信未返回 access_token")
	}
	if result.ExpiresIn <= 0 {
		result.ExpiresIn = 7200
	}
	wxTokenCache.token, wxTokenCache.exp = result.AccessToken, time.Now().Add(time.Duration(result.ExpiresIn)*time.Second)
	return wxTokenCache.token, nil
}

func bindWechatPhone(c *gin.Context) {
	var input struct {
		Code string `json:"code" binding:"required,max=256"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, "手机号授权凭证无效")
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 8*time.Second)
	defer cancel()
	accessToken, err := wechatAccessToken(ctx)
	if err != nil {
		fail(c, "获取微信授权失败，请稍后重试")
		return
	}
	endpoint := "https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=" + url.QueryEscape(accessToken)
	body, _ := json.Marshal(gin.H{"code": input.Code})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(string(body)))
	if err != nil {
		fail(c, "手机号验证失败")
		return
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := wxHTTPClient.Do(req)
	if err != nil {
		fail(c, "手机号验证服务暂时不可用")
		return
	}
	defer resp.Body.Close()
	var result struct {
		ErrCode   int    `json:"errcode"`
		ErrMsg    string `json:"errmsg"`
		PhoneInfo struct {
			PhoneNumber     string `json:"phoneNumber"`
			PurePhoneNumber string `json:"purePhoneNumber"`
			CountryCode     string `json:"countryCode"`
		} `json:"phone_info"`
	}
	if resp.StatusCode != http.StatusOK || json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&result) != nil || (wxAPIError{ErrCode: result.ErrCode, ErrMsg: result.ErrMsg}).error() != nil {
		fail(c, "微信手机号授权失败，请重试")
		return
	}
	phone := strings.TrimSpace(result.PhoneInfo.PhoneNumber)
	pure := strings.TrimSpace(result.PhoneInfo.PurePhoneNumber)
	country := strings.TrimSpace(result.PhoneInfo.CountryCode)
	if phone == "" || pure == "" || country == "" || len(phone) > 30 {
		fail(c, "微信未返回有效手机号")
		return
	}
	id, _ := accountID(c)
	db := datasource.GetMasterDb()
	tx, err := db.BeginTxx(c.Request.Context(), nil)
	if err != nil {
		dbError(c)
		return
	}
	defer tx.Rollback()
	_, err = tx.Exec("UPDATE market_account SET wechat_phone=? WHERE id=?", phone, id)
	if err != nil {
		dbError(c)
		return
	}
	if country == "86" && len(pure) == 11 {
		if _, err = tx.Exec("UPDATE sys_user u JOIN market_account a ON a.login=u.user_name SET u.phonenumber=?,u.update_by='market',u.update_time=NOW() WHERE a.id=? AND u.registration_source='market'", pure, id); err != nil {
			dbError(c)
			return
		}
	}
	if err = tx.Commit(); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"phone": phone})
}
