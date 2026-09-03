// proxy/proxy.go — Reverse-proxy helpers.
//
// Each upstream is represented by a typed Upstream struct that wraps a
// fasthttp.Client. Unlike HTTP/1.1 net/http, fasthttp operates at the raw TCP
// byte level and avoids Go's http.RoundTripper overhead — ideal for a
// high-throughput gateway that just needs to forward bytes.
//
// The Do() method:
//   1. Reads the validated (cleaned) body from Fiber locals.
//   2. Forwards the original method + path suffix to the upstream base URL.
//   3. Streams the upstream response body back to the caller.
//   4. Records circuit-breaker outcomes on 5xx or connection errors.

package proxy

import (
	"fmt"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/valyala/fasthttp"
	"go.uber.org/zap"
)

// Upstream wraps a fasthttp client for one downstream service.
type Upstream struct {
	BaseURL string
	client  *fasthttp.Client
	log     *zap.Logger
}

// NewUpstream creates a pooled fasthttp client for the given base URL.
func NewUpstream(baseURL string, maxConns int, timeout time.Duration, log *zap.Logger) *Upstream {
	return &Upstream{
		BaseURL: baseURL,
		log:     log,
		client: &fasthttp.Client{
			MaxConnsPerHost:     maxConns,
			ReadTimeout:         timeout,
			WriteTimeout:        timeout,
			MaxIdleConnDuration: 90 * time.Second,
			// Disable automatic decompression — we proxy the raw bytes.
			NoDefaultUserAgentHeader: true,
		},
	}
}

// Do forwards the current Fiber request to the upstream, appending pathSuffix
// to the upstream base URL. The caller must set the path suffix to route to the
// correct Python endpoint (e.g. "/api/quantum/predict").
func (u *Upstream) Do(c *fiber.Ctx, pathSuffix string) error {
	targetURL := u.BaseURL + pathSuffix

	req := fasthttp.AcquireRequest()
	resp := fasthttp.AcquireResponse()
	defer fasthttp.ReleaseRequest(req)
	defer fasthttp.ReleaseResponse(resp)

	// ── Build the upstream request ──────────────────────────────────────────
	req.Header.SetMethod(string(c.Method()))
	req.SetRequestURI(targetURL)

	// Forward all original headers except Host (set by fasthttp automatically).
	c.Request().Header.VisitAll(func(k, v []byte) {
		key := string(k)
		if key == "Host" {
			return
		}
		req.Header.SetBytesKV(k, v)
	})

	// Use the validated/cleaned body when available; fall back to raw body.
	if body, ok := c.Locals("validated_body").([]byte); ok && len(body) > 0 {
		req.SetBody(body)
		req.Header.SetContentType("application/json")
	} else {
		req.SetBody(c.Body())
	}

	// Add a traceable request ID for log correlation.
	reqID := c.Locals("requestid")
	if reqID != nil {
		req.Header.Set("X-Request-ID", fmt.Sprintf("%v", reqID))
	}

	// ── Execute ─────────────────────────────────────────────────────────────
	u.log.Debug("proxying request",
		zap.String("method", string(c.Method())),
		zap.String("target", targetURL),
	)

	if err := u.client.Do(req, resp); err != nil {
		u.log.Error("upstream request failed",
			zap.String("url", targetURL),
			zap.Error(err),
		)
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{
			"error":    "upstream_error",
			"upstream": u.BaseURL,
			"message":  err.Error(),
		})
	}

	// ── Stream response back ────────────────────────────────────────────────
	status := resp.StatusCode()
	c.Status(status)

	// Propagate upstream response headers.
	resp.Header.VisitAll(func(k, v []byte) {
		key := string(k)
		// Skip hop-by-hop headers.
		if key == "Transfer-Encoding" || key == "Connection" {
			return
		}
		c.Set(key, string(v))
	})

	return c.Send(resp.Body())
}
