package market

import (
	"bytes"
	"encoding/json"
	"io"
	"mime/multipart"
	"net/http"
	"net/url"

	"github.com/gin-gonic/gin"
)

func checkBeadImage(c *gin.Context) {
	const maxImageBytes = 1 << 20
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxImageBytes+4096)
	if err := c.Request.ParseMultipartForm(maxImageBytes + 4096); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": "invalid"})
		return
	}
	defer c.Request.MultipartForm.RemoveAll()
	file, _, err := c.Request.FormFile("media")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": "invalid"})
		return
	}
	defer file.Close()
	image, err := io.ReadAll(io.LimitReader(file, maxImageBytes+1))
	if err != nil || len(image) > maxImageBytes || http.DetectContentType(image) != "image/jpeg" {
		c.JSON(http.StatusBadRequest, gin.H{"status": "invalid"})
		return
	}

	status, err := requestImageCheck(c.Request, image)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"status": "unavailable"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": status})
}

func requestImageCheck(request *http.Request, image []byte) (string, error) {
	token, err := wechatAccessToken(request.Context())
	if err != nil {
		return "", err
	}
	var body bytes.Buffer
	form := multipart.NewWriter(&body)
	part, err := form.CreateFormFile("media", "image.jpg")
	if err != nil {
		return "", err
	}
	if _, err = part.Write(image); err != nil {
		return "", err
	}
	if err = form.Close(); err != nil {
		return "", err
	}
	endpoint := "https://api.weixin.qq.com/wxa/img_sec_check?access_token=" + url.QueryEscape(token)
	req, err := http.NewRequestWithContext(request.Context(), http.MethodPost, endpoint, &body)
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", form.FormDataContentType())
	response, err := wxHTTPClient.Do(req)
	if err != nil {
		return "", err
	}
	defer response.Body.Close()
	var verdict struct {
		Code *int `json:"errcode"`
	}
	if response.StatusCode == http.StatusOK && json.NewDecoder(io.LimitReader(response.Body, 4096)).Decode(&verdict) == nil && verdict.Code != nil {
		switch *verdict.Code {
		case 0:
			return "pass", nil
		case 87014:
			return "blocked", nil
		}
	}
	return "", io.ErrUnexpectedEOF
}
