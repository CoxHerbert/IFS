package market

import (
	"baize/app/common/baize/baizeContext"
	"baize/app/setting"
	"errors"
	"strings"
	"time"

	"github.com/dgrijalva/jwt-go"
	"github.com/gin-gonic/gin"
)

const claimsKey = "marketAccountId"

func validPhoneNumber(phone string) bool {
	phone = strings.TrimSpace(phone)
	if len(phone) != 11 || phone[0] != '1' || phone[1] < '3' || phone[1] > '9' {
		return false
	}
	for i := 0; i < len(phone); i++ {
		if phone[i] < '0' || phone[i] > '9' {
			return false
		}
	}
	return true
}

type tokenClaims struct {
	AccountID int64 `json:"accountId"`
	jwt.StandardClaims
}

func makeToken(accountID int64) (string, error) {
	// Keep market sessions active for one month, independent of the shorter
	// admin-console token lifetime configured in config.yaml.
	const marketTokenLifetime = 30 * 24 * time.Hour
	claims := tokenClaims{AccountID: accountID, StandardClaims: jwt.StandardClaims{Issuer: "ifs-market", ExpiresAt: time.Now().Add(marketTokenLifetime).Unix()}}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(setting.Conf.TokenConfig.Secret))
}

func parseToken(raw string) (*tokenClaims, error) {
	claims := new(tokenClaims)
	token, err := jwt.ParseWithClaims(raw, claims, func(token *jwt.Token) (interface{}, error) {
		if token.Method != jwt.SigningMethodHS256 {
			return nil, errors.New("unexpected signing method")
		}
		return []byte(setting.Conf.TokenConfig.Secret), nil
	})
	if err != nil || !token.Valid || claims.AccountID <= 0 || claims.Issuer != "ifs-market" {
		return nil, errors.New("invalid token")
	}
	return claims, nil
}

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		parts := strings.SplitN(c.GetHeader("Authorization"), " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			baizeContext.NewBaiZeContext(c).InvalidToken()
			c.Abort()
			return
		}
		claims, err := parseToken(parts[1])
		if err != nil {
			baizeContext.NewBaiZeContext(c).InvalidToken()
			c.Abort()
			return
		}
		c.Set(claimsKey, claims.AccountID)
		c.Next()
	}
}

func accountID(c *gin.Context) (int64, bool) {
	id, ok := c.Get(claimsKey)
	if !ok {
		return 0, false
	}
	value, ok := id.(int64)
	return value, ok
}
