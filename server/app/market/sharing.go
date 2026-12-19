package market

import (
	"baize/app/common/datasource"
	"database/sql"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// recordShare records that an authenticated user opened the native share flow.
// WeChat does not provide a trustworthy callback that confirms a share completed.
func recordShare(c *gin.Context) {
	var input struct {
		Page string `json:"page" binding:"required,max=80"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, "分享页面无效")
		return
	}
	input.Page = strings.TrimSpace(input.Page)
	if input.Page == "" {
		fail(c, "分享页面无效")
		return
	}
	id, valid := accountID(c)
	if !valid {
		fail(c, "用户身份无效")
		return
	}
	if _, err := datasource.GetMasterDb().Exec("INSERT INTO bead_share_event(account_id,page) VALUES(?,?)", id, input.Page); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"recorded": true})
}

// adFreeStatus is intentionally independent from sharing. Ad-free grants can
// be added by a separately verified purchase or reward flow in the future.
func adFreeStatus(c *gin.Context) {
	id, valid := accountID(c)
	if !valid {
		fail(c, "用户身份无效")
		return
	}
	var expires sql.NullTime
	err := datasource.GetMasterDb().Get(&expires, "SELECT MAX(expires_at) FROM bead_ad_free_entitlement WHERE account_id=? AND starts_at<=NOW() AND expires_at>NOW()", id)
	if err != nil {
		dbError(c)
		return
	}
	response := gin.H{"active": expires.Valid, "expiresAt": nil}
	if expires.Valid {
		response["expiresAt"] = expires.Time.Format(time.RFC3339)
	}
	ok(c, response)
}
