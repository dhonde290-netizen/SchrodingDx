// main.go — Quantum Gateway entry point.
//
// Boot sequence:
//   1. Load config from environment.
//   2. Initialise structured zap logger.
//   3. Build Fiber app with custom error handler + request-ID middleware.
//   4. Wire rate-limiter, circuit breakers, and route table.
//   5. Start the server; handle graceful shutdown on SIGINT / SIGTERM.

package main

import (
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/compress"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/gofiber/fiber/v2/middleware/requestid"
	"go.uber.org/zap"

	"quantum-gateway/config"
	"quantum-gateway/middleware"
	"quantum-gateway/proxy"
	"quantum-gateway/routes"
)

func main() {
	// ── 0. Health-check probe mode (invoked by Docker HEALTHCHECK CMD) ──────────
	// When Docker runs the healthcheck it starts a NEW process of this binary
	// with the --health-check flag. That process makes a GET /health to the
	// already-running server and exits 0 (healthy) or 1 (unhealthy).
	if len(os.Args) > 1 && os.Args[1] == "--health-check" {
		port := os.Getenv("PORT")
		if port == "" {
			port = "8001"
		}
		client := &http.Client{Timeout: 3 * time.Second}
		resp, err := client.Get("http://localhost:" + port + "/health")
		if err != nil {
			os.Exit(1)
		}
		_ = resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		os.Exit(0)
	}

	// ── 1. Config ───────────────────────────────────────────────────────────
	cfg := config.Load()

	// ── 2. Structured logger (production-ready JSON output) ─────────────────
	var log *zap.Logger
	var err error
	if os.Getenv("ENV") == "development" {
		log, err = zap.NewDevelopment()
	} else {
		log, err = zap.NewProduction()
	}
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to init logger: %v\n", err)
		os.Exit(1)
	}
	defer log.Sync() //nolint:errcheck

	log.Info("quantum-gateway starting",
		zap.String("port", cfg.Port),
		zap.String("qml_engine", cfg.QMLEngineURL),
		zap.String("langgraph_engine", cfg.LangGraphEngineURL),
	)

	// ── 3. Fiber app ────────────────────────────────────────────────────────
	app := fiber.New(fiber.Config{
		// Surface detailed errors in responses (internal only — never reaches browser).
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			if e, ok := err.(*fiber.Error); ok {
				code = e.Code
			}
			log.Error("unhandled error",
				zap.String("path", c.Path()),
				zap.Int("status", code),
				zap.Error(err),
			)
			return c.Status(code).JSON(fiber.Map{
				"error":   "internal_error",
				"message": err.Error(),
			})
		},
		ReadTimeout:  cfg.ReadTimeout,
		WriteTimeout: cfg.WriteTimeout,
		IdleTimeout:  cfg.IdleTimeout,
		// Disable default-500 panic behaviour — we use the recover middleware.
		DisableStartupMessage: false,
	})

	// ── 4a. Built-in middlewares ─────────────────────────────────────────────
	app.Use(recover.New(recover.Config{EnableStackTrace: true}))
	app.Use(requestid.New())
	app.Use(logger.New(logger.Config{
		Format: "${time} | ${status} | ${latency} | ${ip} | ${method} ${path}\n",
	}))
	app.Use(compress.New(compress.Config{Level: compress.LevelBestSpeed}))

	// CORS: only the internal frontend and the langgraph-engine may call this gateway.
	app.Use(cors.New(cors.Config{
		AllowOrigins: "http://localhost:3000,http://127.0.0.1:3000,http://langgraph-engine:8000,tauri://localhost,https://tauri.localhost",
		AllowMethods: "GET,POST",
		AllowHeaders: "Content-Type,Authorization,X-Request-ID",
	}))

	// ── 4b. Custom rate-limiter ──────────────────────────────────────────────
	app.Use(middleware.NewRateLimiter(cfg.RateLimit, cfg.RateWindow))

	// ── 4c. Upstream proxy clients ───────────────────────────────────────────
	lgUp := proxy.NewUpstream(
		cfg.LangGraphEngineURL,
		cfg.MaxConnsPerHost,
		cfg.ProxyTimeout,
		log.Named("proxy.langgraph"),
	)
	qmlUp := proxy.NewUpstream(
		cfg.QMLEngineURL,
		cfg.MaxConnsPerHost,
		cfg.ProxyTimeout,
		log.Named("proxy.qml_engine"),
	)

	// ── 4d. Circuit breakers ─────────────────────────────────────────────────
	lgCB := middleware.NewCircuitBreaker("langgraph-engine", cfg.CBFailureThreshold, cfg.CBTimeout)
	qmlCB := middleware.NewCircuitBreaker("qml-engine", cfg.CBFailureThreshold, cfg.CBTimeout)

	// ── 4e. Register all routes ──────────────────────────────────────────────
	routes.Register(
		app,
		&routes.Upstreams{LangGraph: lgUp, QMLEngine: qmlUp},
		&routes.CircuitBreakers{LangGraph: lgCB, QMLEngine: qmlCB},
		log,
	)

	// ── 5. Graceful shutdown ─────────────────────────────────────────────────
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		addr := ":" + cfg.Port
		log.Info("quantum-gateway listening", zap.String("addr", addr))
		if err := app.Listen(addr); err != nil {
			log.Fatal("server error", zap.Error(err))
		}
	}()

	<-quit
	log.Info("shutdown signal received — draining connections")
	if err := app.ShutdownWithTimeout(15 * time.Second); err != nil {
		log.Error("forced shutdown after timeout", zap.Error(err))
	}
	log.Info("quantum-gateway shut down cleanly")
}
