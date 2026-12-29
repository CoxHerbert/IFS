package market

import (
	"github.com/gin-gonic/gin"
	uuid "github.com/satori/go.uuid"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSkyVisitorIdentity(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, value := range []string{"", "invalid", uuid.Nil.String(), uuid.NewV4().String()} {
		t.Run(value, func(t *testing.T) {
			response := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(response)
			c.Request = httptest.NewRequest(http.MethodGet, "/market/sky/birds", nil)
			if value != "" {
				c.Request.AddCookie(&http.Cookie{Name: "sky_visitor", Value: value})
			}
			id := skyVisitor(c)
			parsed, err := uuid.FromString(id)
			if err != nil || parsed == uuid.Nil {
				t.Fatal("expected valid nonzero visitor identity")
			}
			if value == id {
				if len(response.Result().Cookies()) != 0 {
					t.Fatal("existing visitor should not be replaced")
				}
			} else {
				cookies := response.Result().Cookies()
				if len(cookies) != 1 || cookies[0].Value != id || !cookies[0].HttpOnly || cookies[0].SameSite != http.SameSiteLaxMode {
					t.Fatal("expected persistent HttpOnly visitor cookie")
				}
			}
		})
	}
}

func TestSkyWritesDoNotRequireLogin(t *testing.T) {
	router := gin.New()
	RegisterRoutes(router.Group(""))
	for _, tc := range []struct{ path, expected string }{
		{"/market/sky/birds", "请填写"},
		{"/market/sky/birds/not-an-id/likes", "小鸟不存在"},
	} {
		t.Run(tc.path, func(t *testing.T) {
			response := httptest.NewRecorder()
			router.ServeHTTP(response, httptest.NewRequest(http.MethodPost, tc.path, nil))
			if !strings.Contains(response.Body.String(), tc.expected) {
				t.Fatalf("anonymous request did not reach handler: %s", response.Body.String())
			}
		})
	}
}
