package market

import (
	"baize/app/setting"
	"encoding/json"
	"github.com/dgrijalva/jwt-go"
	"github.com/gin-gonic/gin"
	"net/http/httptest"
	"testing"
	"time"
)

func TestListingValidity(t *testing.T) {
	now := time.Date(2026, 12, 2, 12, 0, 0, 0, time.Local)
	price := 1900.0
	valid := Listing{Kind: "supply", CargoType: "container", Container: "40HQ", Quantity: 1, Origin: "宁波", Destination: "洛杉矶", Sailing: "2026-12-10", Expires: "2026-12-09", Price: &price}
	for _, tc := range []struct {
		name string
		edit func(*Listing)
		want bool
	}{
		{"valid", func(v *Listing) {}, true},
		{"negotiable", func(v *Listing) { v.Price = nil }, true},
		{"expired", func(v *Listing) { v.Expires = "2026-12-01" }, false},
		{"today inclusive", func(v *Listing) { v.Expires = "2026-12-02" }, true},
		{"long expiry", func(v *Listing) { v.Expires = "2027-04-01" }, false},
		{"invalid date", func(v *Listing) { v.Expires = "2026-02-31" }, false},
		{"missing supply sailing", func(v *Listing) { v.Sailing = "" }, false},
		{"batch eligible supply", func(v *Listing) { v.Sailing = "2026-12-10" }, true},
		{"optional demand sailing", func(v *Listing) { v.Kind = "demand"; v.Sailing = "" }, true},
		{"past sailing", func(v *Listing) { v.Sailing = "2026-12-01" }, false},
		{"zero price", func(v *Listing) { z := 0.0; v.Price = &z }, false},
		{"blank port", func(v *Listing) { v.Origin = "  " }, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			v := valid
			tc.edit(&v)
			if got := validListing(v, now); got != tc.want {
				t.Fatalf("got %v want %v", got, tc.want)
			}
		})
	}
}
func TestTokenIsolation(t *testing.T) {
	// Application configuration is normally loaded before handling requests.
	previous := setting.Conf.TokenConfig
	setting.Conf.TokenConfig = &setting.TokenConfig{Secret: "market-unit-test", Issuer: "ifs-admin"}
	t.Cleanup(func() { setting.Conf.TokenConfig = previous })
	raw, err := makeToken(17)
	if err != nil {
		t.Fatal(err)
	}
	claims, err := parseToken(raw)
	if err != nil || claims.AccountID != 17 {
		t.Fatal("market token rejected", err)
	}
	for _, issuer := range []string{"ledger", "", setting.Conf.TokenConfig.Issuer} {
		other := tokenClaims{AccountID: 17, StandardClaims: jwt.StandardClaims{Issuer: issuer, ExpiresAt: time.Now().Add(time.Hour).Unix()}}
		raw, _ := jwt.NewWithClaims(jwt.SigningMethodHS256, other).SignedString([]byte(setting.Conf.TokenConfig.Secret))
		if _, err := parseToken(raw); err == nil {
			t.Fatal("accepted foreign token")
		}
	}
	expired := tokenClaims{AccountID: 17, StandardClaims: jwt.StandardClaims{Issuer: "ifs-market", ExpiresAt: time.Now().Add(-time.Hour).Unix()}}
	raw, _ = jwt.NewWithClaims(jwt.SigningMethodHS256, expired).SignedString([]byte(setting.Conf.TokenConfig.Secret))
	if _, err := parseToken(raw); err == nil {
		t.Fatal("accepted expired token")
	}
}

func TestUserRoutesRequireAuthentication(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	RegisterRoutes(r.Group(""))
	for _, tc := range []struct{ method, path string }{{"GET", "/market/mine"}, {"GET", "/market/profile"}, {"PUT", "/market/profile"}, {"POST", "/market/listings"}, {"PUT", "/market/listings/1"}, {"DELETE", "/market/listings/1"}, {"GET", "/market/listings/1/contact"}, {"POST", "/market/listings/1/reports"}} {
		t.Run(tc.method+tc.path, func(t *testing.T) {
			w := httptest.NewRecorder()
			r.ServeHTTP(w, httptest.NewRequest(tc.method, tc.path, nil))
			var response struct{ Code int }
			if e := json.Unmarshal(w.Body.Bytes(), &response); e != nil || response.Code != 401 {
				t.Fatalf("unguarded route: %s", w.Body.String())
			}
		})
	}
}
func TestAuthThrottle(t *testing.T) {
	authAttempts.Lock()
	authAttempts.entries = make(map[string]attemptWindow)
	authAttempts.Unlock()
	r := gin.New()
	r.POST("/auth", authLimit, func(c *gin.Context) { c.Status(204) })
	for i := 0; i < 11; i++ {
		w := httptest.NewRecorder()
		req := httptest.NewRequest("POST", "/auth", nil)
		req.RemoteAddr = "192.0.2.1:1234"
		r.ServeHTTP(w, req)
		want := 204
		if i == 10 {
			want = 429
		}
		if w.Code != want {
			t.Fatalf("attempt %d: got %d want %d", i+1, w.Code, want)
		}
	}
}
