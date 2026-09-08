// routes/quantum_routes.go — All /api/quantum/* and /predict/* route handlers.
//
// Route table:
//
//   GET  /health                      → gateway self-health + CB status
//   GET  /api/quantum/health          → langgraph-engine health (proxied)
//   POST /api/quantum/ingest          → langgraph-engine /api/analyze (ingest)
//   POST /api/quantum/predict         → langgraph-engine /api/pipeline/start
//   GET  /api/quantum/predict/:id     → langgraph-engine /api/pipeline/status/:id
//   GET  /api/quantum/stream/:id      → langgraph-engine /api/pipeline/stream/:id (SSE)
//   POST /api/quantum/train           → qml-engine /train
//   POST /api/quantum/explain         → langgraph-engine /api/pipeline/explain (lazy XAI)
//   POST /api/quantum/benchmark/run   → qml-engine /benchmark
//   POST /api/quantum/circuit/inspect → qml-engine /circuit/inspect
//   POST /predict/activity            → qml-engine /predict/activity

package routes

import (
	"fmt"
	"runtime"
	"time"

	"github.com/gofiber/fiber/v2"
	"go.uber.org/zap"

	"quantum-gateway/middleware"
	"quantum-gateway/proxy"
)

// Upstreams bundles the two downstream services.
type Upstreams struct {
	LangGraph *proxy.Upstream
	QMLEngine *proxy.Upstream
}

// CircuitBreakers holds per-upstream breakers.
type CircuitBreakers struct {
	LangGraph *middleware.CircuitBreaker
	QMLEngine *middleware.CircuitBreaker
}

var _startTime = time.Now()

// Register wires all routes onto the Fiber app.
func Register(
	app *fiber.App,
	up *Upstreams,
	cb *CircuitBreakers,
	log *zap.Logger,
) {
	// ── Gateway self-health (never proxied) ────────────────────────────────
	app.Get("/health", func(c *fiber.Ctx) error {
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		return c.JSON(fiber.Map{
			"status":       "ok",
			"service":      "quantum-gateway",
			"version":      "1.0.0",
			"uptime":       fmt.Sprintf("%.0fs", time.Since(_startTime).Seconds()),
			"goroutines":   runtime.NumGoroutine(),
			"heap_alloc_mb": fmt.Sprintf("%.1f", float64(m.HeapAlloc)/1e6),
			"circuit_breakers": fiber.Map{
				"langgraph": cb.LangGraph.Status(),
				"qml_engine": cb.QMLEngine.Status(),
			},
		})
	})

	// ── Upstream health probes (proxied) ───────────────────────────────────
	app.Get("/api/quantum/health", middleware.Guard(cb.LangGraph), func(c *fiber.Ctx) error {
		return up.LangGraph.Do(c, "/")
	})

	// ── Ingest: multi-modal data validation ───────────────────────────────
	app.Post("/api/quantum/ingest",
		middleware.ValidateIngestRequest(),
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			return up.LangGraph.Do(c, "/api/analyze")
		},
	)

	// ── Predict: start async pipeline, returns 202 + task_id ──────────────
	app.Post("/api/quantum/predict",
		middleware.ValidatePredictRequest(),
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			return up.LangGraph.Do(c, "/api/pipeline/start")
		},
	)

	// ── Predict: poll status ───────────────────────────────────────────────
	app.Get("/api/quantum/predict/:task_id",
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			tid := c.Params("task_id")
			return up.LangGraph.Do(c, "/api/pipeline/status/"+tid)
		},
	)

	// ── Predict: poll status (alternate route) ──────────────────────────────
	app.Get("/api/quantum/status/:task_id",
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			tid := c.Params("task_id")
			return up.LangGraph.Do(c, "/api/pipeline/status/"+tid)
		},
	)

	// ── SSE stream: real-time pipeline progress ────────────────────────────
	// Note: We do NOT apply the circuit breaker here so SSE connections are
	// never dropped mid-stream. Instead we let the upstream terminate naturally.
	app.Get("/api/quantum/stream/:task_id", func(c *fiber.Ctx) error {
		tid := c.Params("task_id")
		// Tell fasthttp not to buffer — we need raw streaming.
		c.Set("X-Accel-Buffering", "no")
		return up.LangGraph.Do(c, "/api/pipeline/stream/"+tid)
	})

	// ── Train: async hybrid training job ──────────────────────────────────
	app.Post("/api/quantum/train",
		middleware.ValidateTrainRequest(),
		middleware.Guard(cb.QMLEngine),
		func(c *fiber.Ctx) error {
			return up.QMLEngine.Do(c, "/train")
		},
	)

	// ── Explain: lazy Q-XAI, triggered on-demand ──────────────────────────
	app.Post("/api/quantum/explain",
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			return up.LangGraph.Do(c, "/api/pipeline/explain")
		},
	)

	// ── Benchmark: QML vs Classical comparison ────────────────────────────
	app.Post("/api/quantum/benchmark/run",
		middleware.ValidateBenchmarkRequest(),
		middleware.Guard(cb.QMLEngine),
		func(c *fiber.Ctx) error {
			return up.QMLEngine.Do(c, "/benchmark")
		},
	)

	// ── Circuit inspect: validates QASM string, returns diagram SVG ───────
	app.Post("/api/quantum/circuit/inspect",
		middleware.Guard(cb.QMLEngine),
		func(c *fiber.Ctx) error {
			return up.QMLEngine.Do(c, "/circuit/inspect")
		},
	)

	// ── Activity prediction: on-target cleavage efficiency ────────────────
	// Kept for backward compatibility with direct callers of the old gateway.
	app.Post("/predict/activity",
		middleware.Guard(cb.QMLEngine),
		func(c *fiber.Ctx) error {
			return up.QMLEngine.Do(c, "/predict/activity")
		},
	)

	// ── Human review override (pass-through, no extra validation) ─────────
	app.Post("/api/pipeline/human-review",
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			return up.LangGraph.Do(c, "/api/pipeline/human-review")
		},
	)

	// ── CSV export ─────────────────────────────────────────────────────────
	app.Get("/api/export/:task_id",
		middleware.Guard(cb.LangGraph),
		func(c *fiber.Ctx) error {
			tid := c.Params("task_id")
			return up.LangGraph.Do(c, "/api/export/"+tid)
		},
	)

	// ── 404 catch-all ──────────────────────────────────────────────────────
	app.Use(func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": fmt.Sprintf("No route registered for %s %s", c.Method(), c.Path()),
		})
	})

	log.Info("quantum-gateway routes registered",
		zap.Int("total_routes", len(app.Stack())),
	)
}
