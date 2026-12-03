package market

import (
	"github.com/gin-gonic/gin"
	"sync"
	"time"
)

// Short-lived, bounded login throttling. Deployments with multiple API replicas
// should also enforce a shared limit at the gateway.
var authAttempts = struct {
	sync.Mutex
	entries map[string]attemptWindow
}{entries: make(map[string]attemptWindow)}

type attemptWindow struct {
	since time.Time
	count int
}

func authLimit(c *gin.Context) {
	now := time.Now()
	key := c.RemoteIP()
	authAttempts.Lock()
	for ip, w := range authAttempts.entries {
		if now.Sub(w.since) >= time.Minute {
			delete(authAttempts.entries, ip)
		}
	}
	w := authAttempts.entries[key]
	allowed := w.count < 10 && (w.count > 0 || len(authAttempts.entries) < 5000)
	if allowed {
		if w.count == 0 {
			w.since = now
		}
		w.count++
		authAttempts.entries[key] = w
	}
	authAttempts.Unlock()
	if !allowed {
		c.JSON(429, gin.H{"code": 429, "msg": "操作频繁，请稍后重试"})
		c.Abort()
		return
	}
	c.Next()
}
