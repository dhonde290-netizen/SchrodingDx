// config/config.go — Runtime configuration loader.
// All values are read from environment variables (injected by Docker Compose).
// Sane defaults make the gateway runnable locally without a .env file.

package config

import (
	"os"
	"strconv"
	"time"
)

// Config holds every tunable knob for the gateway process.
type Config struct {
	// HTTP server
	Port         string
	ReadTimeout  time.Duration
	WriteTimeout time.Duration
	IdleTimeout  time.Duration

	// Upstream services (internal Docker network hostnames)
	QMLEngineURL       string // e.g. http://qml-engine:9000
	LangGraphEngineURL string // e.g. http://langgraph-engine:8000
	PreprocessorURL    string // e.g. http://preprocessor:8003

	// Proxy tuning
	ProxyTimeout      time.Duration
	MaxConnsPerHost   int
	MaxIdleConns      int

	// Rate limiter
	RateLimit  int           // max requests
	RateWindow time.Duration // per window

	// Circuit breaker
	CBFailureThreshold uint32        // consecutive failures to open circuit
	CBTimeout          time.Duration // how long to keep circuit open before half-open
}

// Load reads the environment and returns a populated Config.
func Load() *Config {
	return &Config{
		Port:               getEnv("GATEWAY_PORT", "8001"),
		ReadTimeout:        getDuration("GATEWAY_READ_TIMEOUT_MS", 5000),
		WriteTimeout:       getDuration("GATEWAY_WRITE_TIMEOUT_MS", 120000),
		IdleTimeout:        getDuration("GATEWAY_IDLE_TIMEOUT_MS", 60000),
		QMLEngineURL:       getEnv("QML_ENGINE_URL", "http://qml-engine:9000"),
		LangGraphEngineURL: getEnv("LANGGRAPH_ENGINE_URL", "http://langgraph-engine:8000"),
		PreprocessorURL:    getEnv("PREPROCESSOR_URL", "http://preprocessor:8003"),
		ProxyTimeout:       getDuration("PROXY_TIMEOUT_MS", 90000),
		MaxConnsPerHost:    getInt("PROXY_MAX_CONNS_PER_HOST", 256),
		MaxIdleConns:       getInt("PROXY_MAX_IDLE_CONNS", 128),
		RateLimit:          getInt("RATE_LIMIT_MAX_REQUESTS", 60),
		RateWindow:         getDuration("RATE_LIMIT_WINDOW_MS", 60000),
		CBFailureThreshold: uint32(getInt("CB_FAILURE_THRESHOLD", 5)),
		CBTimeout:          getDuration("CB_TIMEOUT_MS", 30000),
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}

func getDuration(key string, fallbackMS int) time.Duration {
	ms := getInt(key, fallbackMS)
	return time.Duration(ms) * time.Millisecond
}
