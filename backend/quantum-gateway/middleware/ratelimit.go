// middleware/ratelimit.go — Per-IP sliding-window rate limiter using Fiber's
// built-in limiter backed by an in-process sync.Map (zero external dependency).
//
// Strategy: token bucket per IP. On every incoming request the middleware checks
// whether the caller has exceeded the configured limit for the rolling window.
// Responses are enriched with standard X-RateLimit-* headers so clients can
// back off gracefully.

package middleware

import (
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
)

type ipRecord struct {
	mu        sync.Mutex
	hits      []int64 // Unix nanosecond timestamps of each hit in the window
}

// RateLimiter is a sliding-window, per-IP rate limiter.
type RateLimiter struct {
	limit  int
	window time.Duration
	store  sync.Map // map[string]*ipRecord
}

// NewRateLimiter creates a middleware handler.
//   - limit:  maximum allowed requests per window
//   - window: duration of the rolling window
func NewRateLimiter(limit int, window time.Duration) fiber.Handler {
	rl := &RateLimiter{limit: limit, window: window}

	return func(c *fiber.Ctx) error {
		ip := c.IP()
		now := time.Now()
		windowNs := window.Nanoseconds()
		nowNs := now.UnixNano()

		v, _ := rl.store.LoadOrStore(ip, &ipRecord{})
		rec := v.(*ipRecord)

		rec.mu.Lock()
		// Evict timestamps older than the window.
		cutoff := nowNs - windowNs
		filtered := rec.hits[:0]
		for _, t := range rec.hits {
			if t >= cutoff {
				filtered = append(filtered, t)
			}
		}
		rec.hits = filtered

		count := len(rec.hits)
		if count >= rl.limit {
			rec.mu.Unlock()
			remaining := 0
			reset := time.Unix(0, rec.hits[0]+windowNs)
			c.Set("X-RateLimit-Limit", string(rune('0'+rl.limit)))
			c.Set("X-RateLimit-Remaining", "0")
			c.Set("X-RateLimit-Reset", reset.UTC().Format(time.RFC3339))
			c.Set("Retry-After", reset.UTC().Format(time.RFC3339))
			_ = remaining
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"error":       "rate_limit_exceeded",
				"message":     "Too many requests. Please slow down.",
				"retry_after": reset.UTC().Format(time.RFC3339),
			})
		}

		rec.hits = append(rec.hits, nowNs)
		remaining := rl.limit - len(rec.hits)
		rec.mu.Unlock()

		c.Set("X-RateLimit-Limit", strconv(rl.limit))
		c.Set("X-RateLimit-Remaining", strconv(remaining))
		c.Set("X-RateLimit-Window", window.String())

		return c.Next()
	}
}

func strconv(n int) string {
	if n == 0 {
		return "0"
	}
	buf := make([]byte, 0, 10)
	for n > 0 {
		buf = append([]byte{byte('0' + n%10)}, buf...)
		n /= 10
	}
	return string(buf)
}
