package market

import (
	"baize/app/common/baize/baizeContext"
	"baize/app/common/datasource"
	"baize/app/common/middlewares"
	"baize/app/system/service/loginService/loginServiceImpl"
	systemService "baize/app/system/service/systemService/systemServiceImpl"
	"baize/app/utils/bCryptPasswordEncoder"
	"database/sql"
	"github.com/gin-gonic/gin"
	"math"
	"strconv"
	"strings"
	"time"
)

// 供需类型字典，用户端、后台管理、门户共用；字典维护在系统字典 sys_dict_data/sys_dict_type
const listingKindDictType = "market_listing_kind"
const phoneDialCodeDictType = "market_phone_dial_code"

type Listing struct {
	ID          int64    `db:"id" json:"id"`
	AccountID   int64    `db:"account_id" json:"accountId"`
	Kind        string   `db:"kind" json:"kind" binding:"required,oneof=supply demand"`
	CargoType   string   `db:"cargo_type" json:"cargoType"`
	Origin      string   `db:"origin" json:"origin" binding:"required,max=60"`
	Destination string   `db:"destination" json:"destination" binding:"required,max=60"`
	Carrier     string   `db:"carrier" json:"carrier" binding:"max=60"`
	Container   string   `db:"container" json:"container" binding:"required,oneof=20GP 40GP 40HQ"`
	Quantity    float64  `db:"quantity" json:"quantity" binding:"required,gt=0,lte=999999999"`
	Price       *float64 `db:"price" json:"price"`
	Sailing     string   `db:"sailing" json:"sailing"`
	Expires     string   `db:"expires" json:"expires" binding:"required"`
	Note        string   `db:"note" json:"note" binding:"max=300"`
	Status      string   `db:"status" json:"status"`
	Company     string   `db:"company" json:"company"`
	AccountType string   `db:"account_type" json:"accountType"`
	Contact     string   `db:"contact" json:"contact"`
	Verified    bool     `db:"verified" json:"verified"`
	Created     string   `db:"created" json:"created"`
}

func validListing(v Listing, now time.Time) bool {
	end, e := time.ParseInLocation("2006-01-02", v.Expires, now.Location())
	if e != nil || !end.Add(24*time.Hour).After(now) || end.After(now.AddDate(0, 0, 90)) {
		return false
	}
	if v.CargoType == "" {
		v.CargoType = "container"
	}
	if v.CargoType != "container" && v.CargoType != "bulk" {
		return false
	}
	if math.IsNaN(v.Quantity) || math.IsInf(v.Quantity, 0) || v.Quantity <= 0 || v.Quantity > 999999999 || (v.CargoType == "container" && (math.Trunc(v.Quantity) != v.Quantity || v.Quantity > 9999)) {
		return false
	}
	if v.Price != nil && (math.IsNaN(*v.Price) || math.IsInf(*v.Price, 0) || *v.Price <= 0 || *v.Price > 1000000) {
		return false
	}
	if v.CargoType == "container" && v.Kind == "supply" && v.Sailing == "" {
		return false
	}
	if v.Sailing != "" {
		s, e := time.ParseInLocation("2006-01-02", v.Sailing, now.Location())
		if e != nil || s.Before(time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())) {
			return false
		}
	}
	return strings.TrimSpace(v.Origin) != "" && strings.TrimSpace(v.Destination) != ""
}
func cargoType(value string) string {
	if value == "bulk" {
		return "bulk"
	}
	return "container"
}
func ok(c *gin.Context, v interface{}) { baizeContext.NewBaiZeContext(c).SuccessData(v) }
func fail(c *gin.Context, s string)    { baizeContext.NewBaiZeContext(c).Waring(s) }
func dbError(c *gin.Context)           { baizeContext.NewBaiZeContext(c).BzError() }
func RegisterRoutes(r *gin.RouterGroup) {
	p := r.Group("/market")
	p.GET("/auth/captcha", GetCaptcha)
	p.POST("/auth/wechat", authLimit, wechatLogin)
	p.POST("/bead/image-check", authLimit, checkBeadImage)
	p.POST("/auth/:action", authLimit, authenticate)
	p.GET("/dict/kinds", dictKinds)
	p.GET("/dict/phone-codes", phoneDialCodes)
	p.GET("/listings", list)
	u := p.Group("")
	u.Use(AuthMiddleware())
	u.POST("/wechat/phone", bindWechatPhone)
	u.POST("/shares", recordShare)
	u.GET("/ad-free", adFreeStatus)
	u.GET("/mine", list)
	u.GET("/profile", profile)
	u.PUT("/profile", saveProfile)
	u.PUT("/password", changePassword)
	u.POST("/listings", save)
	u.POST("/listings/batch", saveBatch)
	u.PUT("/listings/:id", save)
	u.DELETE("/listings/:id", withdraw)
	u.GET("/listings/:id/contact", contact)
	u.POST("/listings/:id/contact-requests", requestContact)
	u.GET("/contact-requests", myContactRequests)
	u.PUT("/contact-requests/:id", reviewMyContactRequest)
	u.POST("/listings/:id/reports", report)
	u.POST("/feedback", createFeedback)
	u.POST("/sky/birds", submitSkyBird)
	u.POST("/sky/birds/:id/likes", toggleSkyLike)
	u.GET("/sky/my/birds", mySkyBirds)
	p.GET("/sky/birds", skyBirds)
	p.GET("/sky/birds/:id/image", skyBirdImage)
	a := r.Group("/market/admin")
	a.Use(middlewares.JWTAuthMiddleware())
	a.GET("/listings", middlewares.HasPermission("market:listing:list"), list)
	a.PUT("/listings/:id/status", middlewares.HasPermission("market:listing:review"), review)
	a.GET("/reports", middlewares.HasPermission("market:report:list"), reports)
	a.PUT("/reports/:id", middlewares.HasPermission("market:report:review"), resolve)
	a.PUT("/reports/:id/withdraw", middlewares.HasPermission("market:report:review"), middlewares.HasPermission("market:listing:review"), withdrawReport)
	a.GET("/accounts", middlewares.HasPermission("market:account:list"), accounts)
	a.PUT("/accounts/:id/verify", middlewares.HasPermission("market:account:verify"), verify)
	a.GET("/contact-requests", middlewares.HasPermission("market:contact:list"), contactRequests)
	a.PUT("/contact-requests/:id", middlewares.HasPermission("market:contact:review"), reviewContactRequest)
	a.GET("/contact-requests/settings", middlewares.HasPermission("market:contact:list"), contactRequestSettings)
	a.PUT("/contact-requests/settings", middlewares.HasPermission("market:contact:review"), updateContactRequestSettings)
	a.GET("/feedback", middlewares.HasPermission("market:feedback:list"), feedbackList)
	a.PUT("/feedback/:id", middlewares.HasPermission("market:feedback:review"), reviewFeedback)
	a.GET("/sky/birds", middlewares.HasPermission("market:sky:list"), adminSkyBirds)
	a.GET("/sky/birds/:id/image", middlewares.HasPermission("market:sky:list"), adminSkyBirdImage)
	a.PUT("/sky/birds/:id/status", middlewares.HasPermission("market:sky:review"), reviewSkyBirdStatus)
}
func dictKinds(c *gin.Context) {
	ok(c, systemService.GetDictDataService().SelectDictDataByType(listingKindDictType))
}
func phoneDialCodes(c *gin.Context) {
	ok(c, systemService.GetDictDataService().SelectDictDataByType(phoneDialCodeDictType))
}
func authenticate(c *gin.Context) {
	var v struct {
		Login       string `json:"login" binding:"required,min=3,max=30"`
		Password    string `json:"password" binding:"required,min=8,max=72"`
		CaptchaID   string `json:"captchaId" binding:"required"`
		CaptchaCode string `json:"captchaCode" binding:"required"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "请填写账号、密码和验证码")
		return
	}
	login := strings.TrimSpace(v.Login)
	if !validPhoneNumber(login) {
		fail(c, "请输入有效手机号（8-15 位数字，国际号码请带国家码）")
		return
	}
	if !loginServiceImpl.VerityCaptcha(v.CaptchaID, strings.TrimSpace(v.CaptchaCode)) {
		fail(c, "验证码错误或已过期")
		return
	}
	db := datasource.GetMasterDb()
	var id int64
	var hash string
	if c.Param("action") == "register" {
		hash = bCryptPasswordEncoder.HashPassword(v.Password)
		tx, e := db.BeginTxx(c.Request.Context(), nil)
		if e != nil {
			dbError(c)
			return
		}
		defer tx.Rollback()
		_, e = tx.Exec("INSERT INTO sys_user(user_name,nick_name,phonenumber,user_type,sex,password,status,del_flag,registration_source,create_by,create_time,update_by,update_time,remark) VALUES(?,?,?, '00','2',?,'0','0','market','market',NOW(),'market',NOW(),'海运供需用户')", login, login, login, hash)
		if e != nil {
			fail(c, "注册失败，请更换账号后重试")
			return
		}
		account, e := tx.Exec("INSERT INTO market_account(login,password_hash,phone) VALUES(?,'',?)", login, login)
		if e != nil {
			fail(c, "注册失败，请更换账号后重试")
			return
		}
		id, e = account.LastInsertId()
		if e != nil {
			dbError(c)
			return
		}
		if e = tx.Commit(); e != nil {
			dbError(c)
			return
		}
	} else if c.Param("action") == "login" {
		e := db.QueryRow("SELECT a.id,u.password FROM market_account a JOIN sys_user u ON u.user_name=a.login WHERE a.login=? AND u.registration_source='market' AND u.status='0' AND u.del_flag='0'", login).Scan(&id, &hash)
		if e != nil || !bCryptPasswordEncoder.CheckPasswordHash(v.Password, hash) {
			fail(c, "账号或密码错误")
			return
		}
	} else {
		fail(c, "无效操作")
		return
	}
	token, e := makeToken(id)
	if e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"token": token})
}

func GetCaptcha(c *gin.Context) {
	ok(c, loginServiceImpl.GenerateCode())
}

const columns = `l.id,l.account_id,l.kind,COALESCE(l.cargo_type,'container') cargo_type,l.origin,l.destination,l.carrier,l.container,l.quantity,l.price,COALESCE(DATE_FORMAT(l.sailing,'%Y-%m-%d'),'') sailing,DATE_FORMAT(l.expires,'%Y-%m-%d') expires,l.note,CASE WHEN l.expires<CURDATE() THEN 'expired' ELSE l.status END status,a.company,a.account_type,a.contact,(a.verification='approved') verified,DATE_FORMAT(l.created,'%Y-%m-%d %H:%i') created`

func list(c *gin.Context) {
	where := " WHERE 1=1"
	args := []interface{}{}
	admin := strings.Contains(c.FullPath(), "/admin/")
	mine := strings.HasSuffix(c.FullPath(), "/mine")
	if mine {
		id, _ := accountID(c)
		where += " AND l.account_id=?"
		args = append(args, id)
	} else if !admin {
		where += " AND l.status='active' AND l.expires>=CURDATE()"
	}
	for _, k := range []string{"origin", "destination", "container"} {
		if v := c.Query(k); v != "" {
			if k == "origin" || k == "destination" {
				where += " AND l." + k + " LIKE ?"
				args = append(args, "%"+strings.TrimSpace(v)+"%")
			} else {
				where += " AND l." + k + "=?"
				args = append(args, v)
			}
		}
	}
	if v := strings.TrimSpace(c.Query("keyword")); v != "" {
		like := "%" + v + "%"
		where += " AND (l.origin LIKE ? OR l.destination LIKE ? OR l.note LIKE ? OR l.carrier LIKE ?)"
		args = append(args, like, like, like, like)
	}
	if v := c.Query("cargoType"); v == "bulk" || v == "container" {
		where += " AND COALESCE(l.cargo_type,'container')=?"
		args = append(args, v)
	}
	if kinds := c.Query("kinds"); kinds != "" {
		parts := strings.Split(kinds, ",")
		placeholders := make([]string, len(parts))
		for i, p := range parts {
			p = strings.TrimSpace(p)
			if p == "" {
				continue
			}
			placeholders[i] = "?"
			args = append(args, p)
		}
		if len(placeholders) > 0 {
			where += " AND l.kind IN (" + strings.Join(placeholders, ",") + ")"
		}
	} else if v := c.Query("kind"); v != "" {
		where += " AND l.kind=?"
		args = append(args, v)
	}
	if v := c.Query("status"); v != "" && (admin || mine) {
		if v == "expired" {
			where += " AND l.expires<CURDATE()"
		} else {
			where += " AND l.status=? AND l.expires>=CURDATE()"
			args = append(args, v)
		}
	}
	if v := c.Query("maxPrice"); v != "" {
		n, e := strconv.ParseFloat(v, 64)
		if e != nil || math.IsNaN(n) || math.IsInf(n, 0) || n < 0 {
			fail(c, "价格无效")
			return
		}
		where += " AND l.price<=?"
		args = append(args, n)
	}
	if v := c.Query("sailing"); v != "" {
		if _, e := time.Parse("2006-01-02", v); e != nil {
			fail(c, "船期无效")
			return
		}
		where += " AND l.sailing>=?"
		args = append(args, v)
	}
	page, _ := strconv.Atoi(c.DefaultQuery("pageNum", "1"))
	size, _ := strconv.Atoi(c.DefaultQuery("pageSize", "20"))
	if page < 1 {
		page = 1
	}
	if size < 1 || size > 100 {
		size = 20
	}
	db := datasource.GetMasterDb()
	var total int64
	if e := db.Get(&total, "SELECT COUNT(*) FROM market_listing l JOIN market_account a ON a.id=l.account_id"+where, args...); e != nil {
		dbError(c)
		return
	}
	rows := []Listing{}
	order := "l.created DESC,l.id DESC"
	if c.Query("sort") == "price" {
		order = "l.price IS NULL,l.price ASC,l.id DESC"
	}
	args = append(args, size, (page-1)*size)
	if e := db.Select(&rows, "SELECT "+columns+" FROM market_listing l JOIN market_account a ON a.id=l.account_id"+where+" ORDER BY "+order+" LIMIT ? OFFSET ?", args...); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}
func save(c *gin.Context) {
	var v Listing
	if c.ShouldBindJSON(&v) != nil || !validListing(v, time.Now()) {
		fail(c, "请检查必填项、价格与日期（有效期最多90天）")
		return
	}
	id, _ := accountID(c)
	db := datasource.GetMasterDb()
	var complete int
	if e := db.Get(&complete, "SELECT COUNT(*) FROM market_account WHERE id=? AND contact<>'' AND (wechat<>'' OR phone<>'')", id); e != nil {
		dbError(c)
		return
	}
	if complete == 0 {
		fail(c, "请先完善联系人和联系方式")
		return
	}
	var sailing interface{}
	if v.Sailing != "" {
		sailing = v.Sailing
	}
	var res sql.Result
	var e error
	if c.Param("id") == "" {
		res, e = db.Exec("INSERT INTO market_listing(account_id,kind,cargo_type,origin,destination,carrier,container,quantity,price,sailing,expires,note,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'active')", id, v.Kind, cargoType(v.CargoType), v.Origin, v.Destination, v.Carrier, v.Container, v.Quantity, v.Price, sailing, v.Expires, v.Note)
	} else {
		// 编辑后保持原上下架状态：仅被管理员下架/驳回的记录保持原状态，未审核过的新记录默认展示中
		res, e = db.Exec("UPDATE market_listing SET kind=?,cargo_type=?,origin=?,destination=?,carrier=?,container=?,quantity=?,price=?,sailing=?,expires=?,note=?,status=CASE WHEN status IN ('withdrawn','rejected') THEN status ELSE 'active' END WHERE id=? AND account_id=?", v.Kind, cargoType(v.CargoType), v.Origin, v.Destination, v.Carrier, v.Container, v.Quantity, v.Price, sailing, v.Expires, v.Note, c.Param("id"), id)
	}
	changed(c, res, e)
}

type batchListingRequest struct {
	Listings []Listing `json:"listings" binding:"required,min=1,max=100,dive"`
}

func saveBatch(c *gin.Context) {
	var req batchListingRequest
	if c.ShouldBindJSON(&req) != nil || len(req.Listings) == 0 || len(req.Listings) > 100 {
		fail(c, "批量提交需包含 1–100 条信息")
		return
	}
	now := time.Now()
	for i, listing := range req.Listings {
		if !validListing(listing, now) {
			fail(c, "第 "+strconv.Itoa(i+1)+" 条信息校验失败，请检查必填项、价格与日期（有效期最多90天）")
			return
		}
	}
	id, _ := accountID(c)
	db := datasource.GetMasterDb()
	var complete int
	if e := db.Get(&complete, "SELECT COUNT(*) FROM market_account WHERE id=? AND contact<>'' AND (wechat<>'' OR phone<>'')", id); e != nil {
		dbError(c)
		return
	}
	if complete == 0 {
		fail(c, "请先完善联系人和联系方式")
		return
	}
	tx, e := db.BeginTxx(c.Request.Context(), nil)
	if e != nil {
		dbError(c)
		return
	}
	defer tx.Rollback()
	for _, listing := range req.Listings {
		var sailing interface{}
		if listing.Sailing != "" {
			sailing = listing.Sailing
		}
		if _, e = tx.Exec("INSERT INTO market_listing(account_id,kind,cargo_type,origin,destination,carrier,container,quantity,price,sailing,expires,note,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'active')", id, listing.Kind, cargoType(listing.CargoType), listing.Origin, listing.Destination, listing.Carrier, listing.Container, listing.Quantity, listing.Price, sailing, listing.Expires, listing.Note); e != nil {
			dbError(c)
			return
		}
	}
	if e = tx.Commit(); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"created": len(req.Listings)})
}

func changed(c *gin.Context, r sql.Result, e error) {
	if e != nil {
		dbError(c)
		return
	}
	n, _ := r.RowsAffected()
	if n == 0 {
		fail(c, "记录不存在或状态未改变")
		return
	}
	ok(c, true)
}
func withdraw(c *gin.Context) {
	id, _ := accountID(c)
	r, e := datasource.GetMasterDb().Exec("UPDATE market_listing SET status='withdrawn' WHERE id=? AND account_id=?", c.Param("id"), id)
	changed(c, r, e)
}

type Profile struct {
	AccountType        string `db:"account_type" json:"accountType" binding:"omitempty,oneof=personal enterprise"`
	Company            string `db:"company" json:"company" binding:"max=100"`
	Contact            string `db:"contact" json:"contact" binding:"max=60"`
	Wechat             string `db:"wechat" json:"wechat" binding:"max=60"`
	Phone              string `db:"phone" json:"phone"`
	WechatPhone        string `db:"wechat_phone" json:"wechatPhone"`
	License            string `db:"license" json:"license" binding:"max=40"`
	Verification       string `db:"verification" json:"verification"`
	AutoApproveContact bool   `db:"auto_approve_contact" json:"autoApproveContact"`
}

func profile(c *gin.Context) {
	id, _ := accountID(c)
	var v Profile
	if e := datasource.GetMasterDb().Get(&v, "SELECT account_type,company,contact,wechat,phone,wechat_phone,license,verification,auto_approve_contact FROM market_account WHERE id=?", id); e != nil {
		dbError(c)
		return
	}
	ok(c, v)
}
func saveProfile(c *gin.Context) {
	var v Profile
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "资料格式无效")
		return
	}
	if v.AccountType == "" {
		v.AccountType = "personal"
	}
	if !validProfilePhone(v.Phone) {
		fail(c, "电话号码格式无效，请检查区号和号码")
		return
	}
	v.Company = strings.TrimSpace(v.Company)
	v.Contact = strings.TrimSpace(v.Contact)
	v.Wechat = strings.TrimSpace(v.Wechat)
	v.License = strings.TrimSpace(v.License)
	id, _ := accountID(c)
	r, e := datasource.GetMasterDb().Exec("UPDATE market_account SET account_type=?,verification=CASE WHEN company<>? OR license<>? THEN 'pending' ELSE verification END,company=?,contact=?,wechat=?,phone=?,license=?,auto_approve_contact=? WHERE id=?", v.AccountType, v.Company, v.License, v.Company, v.Contact, v.Wechat, v.Phone, v.License, v.AutoApproveContact, id)
	if e != nil {
		dbError(c)
		return
	}
	_ = r
	ok(c, true)
}

func validProfilePhone(phone string) bool {
	if phone == "" {
		return true
	}
	if len(phone) < 6 || len(phone) > 16 || phone[0] != '+' {
		return false
	}
	digits := phone[1:]
	for _, digit := range digits {
		if digit < '0' || digit > '9' {
			return false
		}
	}
	if digits[0] == '0' {
		return false
	}
	if strings.HasPrefix(phone, "+86") {
		local := strings.TrimPrefix(phone, "+86")
		return len(digits) == 13 && len(local) == 11 && local[0] == '1' && local[1] >= '3' && local[1] <= '9'
	}
	return true
}

func changePassword(c *gin.Context) {
	var v struct {
		NewPassword string `json:"newPassword" binding:"required,min=8,max=72"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "新密码长度需为 8–72 位")
		return
	}
	id, okID := accountID(c)
	if !okID {
		baizeContext.NewBaiZeContext(c).InvalidToken()
		return
	}
	res, err := datasource.GetMasterDb().Exec("UPDATE sys_user u JOIN market_account a ON a.login=u.user_name SET u.password=?,u.update_by='market',u.update_time=NOW() WHERE a.id=? AND u.registration_source='market' AND u.status='0' AND u.del_flag='0'", bCryptPasswordEncoder.HashPassword(v.NewPassword), id)
	if err != nil {
		dbError(c)
		return
	}
	changed, err := res.RowsAffected()
	if err != nil || changed == 0 {
		fail(c, "账号不存在或不可用")
		return
	}
	ok(c, true)
}
func contact(c *gin.Context) {
	requestContact(c)
}
func requestContact(c *gin.Context) {
	db := datasource.GetMasterDb()
	accountID, _ := accountID(c)
	listingID := c.Param("id")
	var ownerID int64
	if e := db.Get(&ownerID, "SELECT account_id FROM market_listing WHERE id=? AND status='active' AND expires>=CURDATE()", listingID); e != nil {
		fail(c, "信息已下架")
		return
	}
	if ownerID == accountID {
		fail(c, "不能申请查看自己的联系方式")
		return
	}
	var autoApprove bool
	if e := db.Get(&autoApprove, "SELECT auto_approve_contact FROM market_account WHERE id=?", ownerID); e != nil {
		dbError(c)
		return
	}
	status := "pending"
	if autoApprove {
		status = "approved"
	}
	_, e := db.Exec("INSERT INTO market_contact_request(listing_id,requester_id,owner_id,status) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE status=IF(status='approved','approved',VALUES(status)),updated_at=NOW()", listingID, accountID, ownerID, status)
	if e != nil {
		dbError(c)
		return
	}
	var result struct {
		Status string `db:"status" json:"status"`
		Wechat string `db:"wechat" json:"wechat,omitempty"`
		Phone  string `db:"phone" json:"phone,omitempty"`
	}
	if e = db.Get(&result, "SELECT r.status,IF(r.status='approved',a.wechat,'') wechat,IF(r.status='approved',a.phone,'') phone FROM market_contact_request r JOIN market_account a ON a.id=r.owner_id WHERE r.listing_id=? AND r.requester_id=?", listingID, accountID); e != nil {
		dbError(c)
		return
	}
	ok(c, result)
}
func myContactRequests(c *gin.Context) {
	size, offset := pageBounds(c)
	db := datasource.GetMasterDb()
	accountID, okID := accountID(c)
	if !okID {
		baizeContext.NewBaiZeContext(c).InvalidToken()
		return
	}
	where := " WHERE (r.requester_id=? OR r.owner_id=?)"
	args := []any{accountID, accountID}
	switch c.Query("role") {
	case "", "all":
	case "requester":
		where += " AND r.requester_id=?"
		args = append(args, accountID)
	case "owner":
		where += " AND r.owner_id=?"
		args = append(args, accountID)
	default:
		fail(c, "联系方向无效")
		return
	}
	if status := c.Query("status"); status != "" && status != "all" {
		switch status {
		case "pending", "approved", "rejected":
		default:
			fail(c, "联系状态无效")
			return
		}
		where += " AND r.status=?"
		args = append(args, status)
	}
	var total int64
	if e := db.Get(&total, "SELECT COUNT(*) FROM market_contact_request r"+where, args...); e != nil {
		dbError(c)
		return
	}
	rows := []struct {
		ID          int64   `db:"id" json:"id"`
		ListingID   int64   `db:"listing_id" json:"listingId"`
		RequesterID int64   `db:"requester_id" json:"requesterId"`
		OwnerID     int64   `db:"owner_id" json:"ownerId"`
		Requester   string  `db:"requester" json:"requester"`
		Owner       string  `db:"owner" json:"owner"`
		Kind        string  `db:"kind" json:"kind"`
		Origin      string  `db:"origin" json:"origin"`
		Destination string  `db:"destination" json:"destination"`
		Container   string  `db:"container" json:"container"`
		Quantity    float64 `db:"quantity" json:"quantity"`
		Status      string  `db:"status" json:"status"`
		Created     string  `db:"created_at" json:"createdAt"`
		Role        string  `db:"role" json:"role"`
	}{}
	query := `SELECT r.id,r.listing_id,r.requester_id,r.owner_id,ra.login requester,oa.login owner,l.kind,l.origin,l.destination,l.container,l.quantity,r.status,r.created_at,IF(r.requester_id=?, 'requester','owner') role FROM market_contact_request r JOIN market_listing l ON l.id=r.listing_id JOIN market_account ra ON ra.id=r.requester_id JOIN market_account oa ON oa.id=r.owner_id` + where + ` ORDER BY r.id DESC LIMIT ? OFFSET ?`
	selectArgs := append([]any{accountID}, args...)
	selectArgs = append(selectArgs, size, offset)
	if e := db.Select(&rows, query, selectArgs...); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}
func reviewMyContactRequest(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=approved rejected"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	id, valid := accountID(c)
	if !valid {
		baizeContext.NewBaiZeContext(c).InvalidToken()
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_contact_request SET status=?,updated_at=NOW() WHERE id=? AND owner_id=? AND status='pending'", v.Status, c.Param("id"), id)
	changed(c, r, e)
}
func contactRequestSettings(c *gin.Context) {
	var mode string
	if e := datasource.GetMasterDb().Get(&mode, "SELECT setting_value FROM market_setting WHERE setting_key='contact_request_mode'"); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"mode": mode})
}
func updateContactRequestSettings(c *gin.Context) {
	var v struct {
		Mode string `json:"mode" binding:"required,oneof=auto review"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "模式无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_setting SET setting_value=? WHERE setting_key='contact_request_mode'", v.Mode)
	changed(c, r, e)
}
func contactRequests(c *gin.Context) {
	size, offset := pageBounds(c)
	db := datasource.GetMasterDb()
	var total int64
	if e := db.Get(&total, "SELECT COUNT(*) FROM market_contact_request"); e != nil {
		dbError(c)
		return
	}
	rows := []struct {
		ID          int64  `db:"id" json:"id"`
		ListingID   int64  `db:"listing_id" json:"listingId"`
		RequesterID int64  `db:"requester_id" json:"requesterId"`
		OwnerID     int64  `db:"owner_id" json:"ownerId"`
		Requester   string `db:"requester" json:"requester"`
		Owner       string `db:"owner" json:"owner"`
		Kind        string `db:"kind" json:"kind"`
		Origin      string `db:"origin" json:"origin"`
		Destination string `db:"destination" json:"destination"`
		Status      string `db:"status" json:"status"`
		Created     string `db:"created_at" json:"createdAt"`
	}{}
	query := `SELECT r.id,r.listing_id,r.requester_id,r.owner_id,ra.login requester,oa.login owner,l.kind,l.origin,l.destination,r.status,r.created_at FROM market_contact_request r JOIN market_listing l ON l.id=r.listing_id JOIN market_account ra ON ra.id=r.requester_id JOIN market_account oa ON oa.id=r.owner_id ORDER BY r.id DESC LIMIT ? OFFSET ?`
	if e := db.Select(&rows, query, size, offset); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}
func reviewContactRequest(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=approved rejected"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_contact_request SET status=?,updated_at=NOW() WHERE id=? AND status='pending'", v.Status, c.Param("id"))
	changed(c, r, e)
}

func report(c *gin.Context) {
	var v struct {
		Reason string `json:"reason" binding:"required,min=2,max=300"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "请填写举报原因")
		return
	}
	id, _ := accountID(c)
	db := datasource.GetMasterDb()
	tx, e := db.BeginTxx(c.Request.Context(), nil)
	if e != nil {
		dbError(c)
		return
	}
	defer tx.Rollback()
	listingID := c.Param("id")
	result, e := tx.Exec("INSERT IGNORE INTO market_report(listing_id,account_id,reason) SELECT id,?,? FROM market_listing WHERE id=? AND status='active' AND expires>=CURDATE()", id, v.Reason, listingID)
	if e != nil {
		dbError(c)
		return
	}
	inserted, _ := result.RowsAffected()
	if inserted == 0 {
		fail(c, "信息不可举报或你已举报过该信息")
		return
	}
	var count int
	if e = tx.Get(&count, "SELECT COUNT(*) FROM market_report WHERE listing_id=? AND status='pending'", listingID); e != nil {
		dbError(c)
		return
	}
	if count >= 3 {
		if _, e = tx.Exec("UPDATE market_listing SET status='withdrawn' WHERE id=? AND status='active'", listingID); e != nil {
			dbError(c)
			return
		}
		if _, e = tx.Exec("UPDATE market_report SET status='resolved' WHERE listing_id=? AND status='pending'", listingID); e != nil {
			dbError(c)
			return
		}
	}
	if e = tx.Commit(); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"reportCount": count, "autoWithdrawn": count >= 3})
}
func review(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=active rejected withdrawn"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_listing SET status=? WHERE id=? AND (?!='active' OR expires>=CURDATE())", v.Status, c.Param("id"), v.Status)
	changed(c, r, e)
}
func pageBounds(c *gin.Context) (int, int) {
	page, _ := strconv.Atoi(c.DefaultQuery("pageNum", "1"))
	size, _ := strconv.Atoi(c.DefaultQuery("pageSize", "20"))
	if page < 1 {
		page = 1
	}
	if size < 1 || size > 100 {
		size = 20
	}
	return size, (page - 1) * size
}
func reports(c *gin.Context) {
	size, offset := pageBounds(c)
	var total int64
	if e := datasource.GetMasterDb().Get(&total, "SELECT COUNT(*) FROM market_report"); e != nil {
		dbError(c)
		return
	}
	rows := []struct {
		ID          int64  `db:"id" json:"id"`
		ListingID   int64  `db:"listing_id" json:"listingId"`
		Reporter    string `db:"reporter" json:"reporter"`
		Kind        string `db:"kind" json:"kind"`
		Origin      string `db:"origin" json:"origin"`
		Destination string `db:"destination" json:"destination"`
		Reason      string `db:"reason" json:"reason"`
		Status      string `db:"status" json:"status"`
		ReportCount int    `db:"report_count" json:"reportCount"`
	}{}
	if e := datasource.GetMasterDb().Select(&rows, "SELECT r.id,r.listing_id,a.login reporter,l.kind,l.origin,l.destination,r.reason,r.status,(SELECT COUNT(*) FROM market_report x WHERE x.listing_id=r.listing_id AND x.status='pending') report_count FROM market_report r JOIN market_listing l ON l.id=r.listing_id JOIN market_account a ON a.id=r.account_id ORDER BY r.id DESC LIMIT ? OFFSET ?", size, offset); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}
func resolve(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=dismissed"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_report SET status=? WHERE id=?", v.Status, c.Param("id"))
	changed(c, r, e)
}
func accounts(c *gin.Context) {
	size, offset := pageBounds(c)
	var total int64
	if e := datasource.GetMasterDb().Get(&total, "SELECT COUNT(*) FROM market_account"); e != nil {
		dbError(c)
		return
	}
	rows := []struct {
		ID int64 `db:"id" json:"id"`
		Profile
	}{}
	if e := datasource.GetMasterDb().Select(&rows, "SELECT id,auto_approve_contact,account_type,company,contact,wechat,phone,wechat_phone,license,verification FROM market_account ORDER BY id DESC LIMIT ? OFFSET ?", size, offset); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}
func verify(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=approved rejected"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_account SET verification=? WHERE id=? AND company<>'' AND license<>''", v.Status, c.Param("id"))
	changed(c, r, e)
}

// Resolve a valid report and withdraw its listing in one transaction.
func withdrawReport(c *gin.Context) {
	tx, e := datasource.GetMasterDb().BeginTxx(c.Request.Context(), nil)
	if e != nil {
		dbError(c)
		return
	}
	defer tx.Rollback()
	var listingID int64
	if e = tx.Get(&listingID, "SELECT listing_id FROM market_report WHERE id=? AND status='pending' FOR UPDATE", c.Param("id")); e != nil {
		fail(c, "举报不存在或已处理")
		return
	}
	if _, e = tx.Exec("UPDATE market_listing SET status='withdrawn' WHERE id=?", listingID); e != nil {
		dbError(c)
		return
	}
	if _, e = tx.Exec("UPDATE market_report SET status='resolved' WHERE listing_id=? AND status='pending'", listingID); e != nil {
		dbError(c)
		return
	}
	if e = tx.Commit(); e != nil {
		dbError(c)
		return
	}
	ok(c, true)
}

func createFeedback(c *gin.Context) {
	var v struct {
		Category string `json:"category" binding:"required,oneof=issue optimization other"`
		Content  string `json:"content" binding:"required,min=5,max=1000"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "请填写反馈内容（5-1000字）")
		return
	}
	id, valid := accountID(c)
	if !valid {
		baizeContext.NewBaiZeContext(c).InvalidToken()
		return
	}
	_, e := datasource.GetMasterDb().Exec("INSERT INTO market_feedback(account_id,category,content) VALUES(?,?,?)", id, v.Category, strings.TrimSpace(v.Content))
	if e != nil {
		dbError(c)
		return
	}
	ok(c, true)
}

func feedbackList(c *gin.Context) {
	size, offset := pageBounds(c)
	db := datasource.GetMasterDb()
	var total int64
	if e := db.Get(&total, "SELECT COUNT(*) FROM market_feedback"); e != nil {
		dbError(c)
		return
	}
	rows := []struct {
		ID       int64  `db:"id" json:"id"`
		Account  string `db:"account" json:"account"`
		Category string `db:"category" json:"category"`
		Content  string `db:"content" json:"content"`
		Status   string `db:"status" json:"status"`
		Created  string `db:"created_at" json:"createdAt"`
	}{}
	if e := db.Select(&rows, "SELECT f.id,a.login account,f.category,f.content,f.status,f.created_at FROM market_feedback f JOIN market_account a ON a.id=f.account_id ORDER BY f.id DESC LIMIT ? OFFSET ?", size, offset); e != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}

func reviewFeedback(c *gin.Context) {
	var v struct {
		Status string `json:"status" binding:"required,oneof=resolved ignored"`
	}
	if c.ShouldBindJSON(&v) != nil {
		fail(c, "状态无效")
		return
	}
	r, e := datasource.GetMasterDb().Exec("UPDATE market_feedback SET status=? WHERE id=? AND status='pending'", v.Status, c.Param("id"))
	changed(c, r, e)
}
