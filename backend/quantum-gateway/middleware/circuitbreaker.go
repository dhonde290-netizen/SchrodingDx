// middleware/circuitbreaker.go — Per-upstream circuit breaker.
//
// States:
//   CLOSED   — normal traffic flows.
//   OPEN     — upstream is suspected down; requests fail-fast with 503.
//   HALF-OPEN— one probe request allowed; on success → CLOSED, on failure → OPEN.
//
// The implementation is intentionally lightweight (no external library) so the
// gateway binary stays small. Thread-safety is achieved with a single RWMutex.

package middleware

import (
	"fmt"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
)

type cbState int

const (
	StateClosed   cbState = iota // healthy — forward requests
	StateOpen                    // unhealthy — reject immediately
	StateHalfOpen               // recovering — let one probe through
)

// CircuitBreaker tracks failure count for one upstream endpoint.
type CircuitBreaker struct {
	mu               sync.RWMutex
	state            cbState
	failures         uint32
	failureThreshold uint32
	lastFailure      time.Time
	timeout          time.Duration // how long to stay OPEN
	name             string
}

// NewCircuitBreaker creates a named breaker.
func NewCircuitBreaker(name string, failureThreshold uint32, timeout time.Duration) *CircuitBreaker {
	return &CircuitBreaker{
		name:             name,
		failureThreshold: failureThreshold,
		timeout:          timeout,
		state:            StateClosed,
	}
}

// Allow returns true when the breaker permits a request to proceed.
func (cb *CircuitBreaker) Allow() (bool, error) {
	cb.mu.RLock()
	state := cb.state
	lastFail := cb.lastFailure
	cb.mu.RUnlock()

	switch state {
	case StateClosed:
		return true, nil
	case StateOpen:
		if time.Since(lastFail) > cb.timeout {
			// Transition to HALF-OPEN and allow one probe.
			cb.mu.Lock()
			cb.state = StateHalfOpen
			cb.mu.Unlock()
			return true, nil
		}
		return false, fmt.Errorf("circuit breaker OPEN for upstream '%s'", cb.name)
	case StateHalfOpen:
		return true, nil
	default:
		return false, fmt.Errorf("unknown circuit breaker state")
	}
}

// RecordSuccess resets the breaker to CLOSED.
func (cb *CircuitBreaker) RecordSuccess() {
	cb.mu.Lock()
	defer cb.mu.Unlock()
	cb.failures = 0
	cb.state = StateClosed
}

// RecordFailure increments the failure counter, opening the circuit if the
// threshold is exceeded.
func (cb *CircuitBreaker) RecordFailure() {
	cb.mu.Lock()
	defer cb.mu.Unlock()
	cb.failures++
	cb.lastFailure = time.Now()
	if cb.failures >= cb.failureThreshold {
		cb.state = StateOpen
	}
}

// Status returns a human-readable state string for health checks.
func (cb *CircuitBreaker) Status() string {
	cb.mu.RLock()
	defer cb.mu.RUnlock()
	switch cb.state {
	case StateClosed:
		return "closed"
	case StateOpen:
		return "open"
	case StateHalfOpen:
		return "half_open"
	default:
		return "unknown"
	}
}

// Guard is a Fiber middleware factory that wraps a handler with circuit-breaker
// logic for the named upstream.
func Guard(cb *CircuitBreaker) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ok, err := cb.Allow()
		if !ok {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"error":    "upstream_unavailable",
				"upstream": cb.name,
				"message":  err.Error(),
			})
		}
		if err := c.Next(); err != nil {
			cb.RecordFailure()
			return err
		}
		// If the handler responded with a 5xx we also count it as a failure.
		if c.Response().StatusCode() >= 500 {
			cb.RecordFailure()
		} else {
			cb.RecordSuccess()
		}
		return nil
	}
}
