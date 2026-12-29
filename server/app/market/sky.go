package market

import (
	"baize/app/common/datasource"
	"baize/app/setting"
	"baize/app/utils/fileType"
	"baize/app/utils/fileUploadUtils"
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	uuid "github.com/satori/go.uuid"
)

type skyBirdRecord struct {
	ID        int64  `db:"id" json:"id"`
	Name      string `db:"name" json:"name"`
	ImageURL  string `db:"image_url" json:"imageUrl"`
	Likes     int    `db:"likes" json:"likes"`
	CreatedAt string `db:"created_at" json:"createdAt"`
	Status    string `db:"status" json:"status"`
	Author    string `db:"author" json:"author"`
	Liked     bool   `db:"liked" json:"liked"`
}

const skyBirdImagePath = "/sky-bird"

// The anonymous browser identity is scoped to sky ownership and likes only.
func skyVisitor(c *gin.Context) string {
	if value, err := c.Cookie("sky_visitor"); err == nil {
		if id, err := uuid.FromString(value); err == nil && id != uuid.Nil {
			return id.String()
		}
	}
	id := uuid.NewV4().String()
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("sky_visitor", id, 365*24*60*60, "/", "", c.Request.TLS != nil || c.GetHeader("X-Forwarded-Proto") == "https", true)
	return id
}

func skyBirds(c *gin.Context) {
	size, offset := pageBounds(c)
	db := datasource.GetMasterDb()
	var total int64
	if err := db.Get(&total, "SELECT COUNT(*) FROM market_sky_bird WHERE status='active'"); err != nil {
		dbError(c)
		return
	}
	rows := []skyBirdRecord{}
	visitor := skyVisitor(c)
	liked := "EXISTS(SELECT 1 FROM market_sky_bird_visitor_like k WHERE k.bird_id=b.id AND k.visitor_id=?)"
	args := []interface{}{visitor, size, offset}
	if err := db.Select(&rows, `SELECT b.id,b.name,CONCAT('/market/sky/birds/',b.id,'/image') image_url,b.likes,DATE_FORMAT(b.created_at,'%Y-%m-%d %H:%i') created_at,`+liked+` liked FROM market_sky_bird b WHERE b.status='active' ORDER BY b.created_at DESC,b.id DESC LIMIT ? OFFSET ?`, args...); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}

func submitSkyBird(c *gin.Context) {
	visitor := skyVisitor(c)
	name := strings.TrimSpace(c.PostForm("name"))
	if name == "" || len([]rune(name)) > 32 {
		fail(c, "请填写1至32个字符的鸟名字")
		return
	}
	file, err := c.FormFile("image")
	if err != nil || file.Size < 1 || file.Size > 3<<20 {
		fail(c, "请上传不超过3MB的小鸟图片")
		return
	}
	input, err := file.Open()
	if err != nil {
		fail(c, "图片读取失败")
		return
	}
	defer input.Close()
	data, err := io.ReadAll(io.LimitReader(input, (3<<20)+1))
	if err != nil || len(data) < 32 || len(data) > 3<<20 || fileType.GetFileType(data[:16]) != "png" || string(data[:8]) != "\x89PNG\r\n\x1a\n" {
		fail(c, "请上传有效的PNG画作")
		return
	}
	width := int(data[16])<<24 | int(data[17])<<16 | int(data[18])<<8 | int(data[19])
	height := int(data[20])<<24 | int(data[21])<<16 | int(data[22])<<8 | int(data[23])
	if width < 1 || height < 1 || width > 2200 || height > 1500 || int64(width)*int64(height) > 3300000 {
		fail(c, "图片尺寸无效")
		return
	}
	image := fileUploadUtils.Upload(skyBirdImagePath, file)
	if image == "" {
		fail(c, "图片保存失败，请重试")
		return
	}
	result, err := datasource.GetMasterDb().Exec("INSERT INTO market_sky_bird(visitor_id,name,image_path,status) VALUES(?,?,?,'active')", visitor, name, image)
	if err != nil {
		dbError(c)
		return
	}
	id, err := result.LastInsertId()
	if err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"id": id, "imageUrl": "/market/sky/birds/" + strconv.FormatInt(id, 10) + "/image"})
}

func skyBirdImage(c *gin.Context) {
	serveSkyBirdImage(c, true)
}

func adminSkyBirdImage(c *gin.Context) {
	serveSkyBirdImage(c, false)
}

func serveSkyBirdImage(c *gin.Context, activeOnly bool) {
	var path string
	query := "SELECT image_path FROM market_sky_bird WHERE id=?"
	if activeOnly {
		query += " AND status='active'"
	}
	if err := datasource.GetMasterDb().Get(&path, query, c.Param("id")); err != nil {
		c.Status(http.StatusNotFound)
		return
	}
	// Match the upload path exactly, including legacy paths without a leading slash.
	c.File(setting.Conf.Profile + path)
}

func toggleSkyLike(c *gin.Context) {
	visitor := skyVisitor(c)
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id < 1 {
		fail(c, "小鸟不存在")
		return
	}
	tx, err := datasource.GetMasterDb().BeginTxx(c.Request.Context(), nil)
	if err != nil {
		dbError(c)
		return
	}
	defer tx.Rollback()
	var status string
	if err = tx.Get(&status, "SELECT status FROM market_sky_bird WHERE id=? FOR UPDATE", id); err != nil {
		fail(c, "小鸟不存在")
		return
	}
	if status != "active" {
		fail(c, "这只小鸟暂不可点赞")
		return
	}
	var existing int
	if err = tx.Get(&existing, "SELECT COUNT(*) FROM market_sky_bird_visitor_like WHERE bird_id=? AND visitor_id=?", id, visitor); err != nil {
		dbError(c)
		return
	}
	liked := existing == 0
	if liked {
		_, err = tx.Exec("INSERT INTO market_sky_bird_visitor_like(bird_id,visitor_id) VALUES(?,?)", id, visitor)
		if err == nil {
			_, err = tx.Exec("UPDATE market_sky_bird SET likes=likes+1 WHERE id=?", id)
		}
	} else {
		_, err = tx.Exec("DELETE FROM market_sky_bird_visitor_like WHERE bird_id=? AND visitor_id=?", id, visitor)
		if err == nil {
			_, err = tx.Exec("UPDATE market_sky_bird SET likes=GREATEST(likes-1,0) WHERE id=?", id)
		}
	}
	if err != nil {
		dbError(c)
		return
	}
	var likes int
	if err = tx.Get(&likes, "SELECT likes FROM market_sky_bird WHERE id=?", id); err != nil {
		dbError(c)
		return
	}
	if err = tx.Commit(); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"liked": liked, "likes": likes})
}

func mySkyBirds(c *gin.Context) {
	visitor := skyVisitor(c)
	size, offset := pageBounds(c)
	db := datasource.GetMasterDb()
	var total int64
	if err := db.Get(&total, "SELECT COUNT(*) FROM market_sky_bird WHERE visitor_id=?", visitor); err != nil {
		dbError(c)
		return
	}
	rows := []skyBirdRecord{}
	if err := db.Select(&rows, `SELECT id,name,CONCAT('/market/sky/birds/',id,'/image') image_url,likes,DATE_FORMAT(created_at,'%Y-%m-%d %H:%i') created_at,status,0 liked FROM market_sky_bird WHERE visitor_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`, visitor, size, offset); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}

func adminSkyBirds(c *gin.Context) {
	size, offset := pageBounds(c)
	where := " WHERE 1=1"
	args := []interface{}{}
	if name := strings.TrimSpace(c.Query("name")); name != "" {
		where += " AND (b.name LIKE ? OR a.login LIKE ?)"
		args = append(args, "%"+name+"%", "%"+name+"%")
	}
	if status := c.Query("status"); status == "active" || status == "hidden" {
		where += " AND b.status=?"
		args = append(args, status)
	}
	db := datasource.GetMasterDb()
	var total int64
	if err := db.Get(&total, "SELECT COUNT(*) FROM market_sky_bird b LEFT JOIN market_account a ON a.id=b.account_id"+where, args...); err != nil {
		dbError(c)
		return
	}
	rows := []skyBirdRecord{}
	paged := append(append([]interface{}{}, args...), size, offset)
	if err := db.Select(&rows, `SELECT b.id,b.name,CONCAT('/market/sky/birds/',b.id,'/image') image_url,b.likes,DATE_FORMAT(b.created_at,'%Y-%m-%d %H:%i') created_at,b.status,COALESCE(a.login,'匿名画家') author,0 liked FROM market_sky_bird b LEFT JOIN market_account a ON a.id=b.account_id`+where+" ORDER BY b.likes DESC,b.created_at DESC LIMIT ? OFFSET ?", paged...); err != nil {
		dbError(c)
		return
	}
	ok(c, gin.H{"rows": rows, "total": total})
}

func reviewSkyBirdStatus(c *gin.Context) {
	var input struct {
		Status string `json:"status" binding:"required,oneof=active hidden"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, "状态无效")
		return
	}
	result, err := datasource.GetMasterDb().Exec("UPDATE market_sky_bird SET status=? WHERE id=?", input.Status, c.Param("id"))
	changed(c, result, err)
}
