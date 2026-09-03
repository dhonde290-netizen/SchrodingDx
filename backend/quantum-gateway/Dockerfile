# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: Builder
# Uses the official Go image to compile a statically linked binary.
# The binary has NO runtime dependencies — it copies into a scratch image.
# ─────────────────────────────────────────────────────────────────────────────
FROM golang:1.22-alpine AS builder

WORKDIR /build

# Install git (required by go mod download for some indirect deps)
RUN apk add --no-cache git

# Copy dependency manifests first — Docker layer cache will skip go mod download
# on subsequent builds if go.mod / go.sum haven't changed.
COPY go.mod go.sum ./
RUN go mod download

# Copy source code and build a fully static binary.
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build \
    -ldflags="-w -s -X main.buildVersion=$(git describe --tags --always --dirty 2>/dev/null || echo dev)" \
    -o /build/quantum-gateway \
    ./main.go

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: Runtime image (scratch — smallest possible image)
# scratch contains nothing — not even a shell. The binary is self-contained.
# Estimated final image size: ~12 MB
# ─────────────────────────────────────────────────────────────────────────────
FROM scratch

# Copy CA certificates so the gateway can make HTTPS calls to external APIs.
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/

# Copy the compiled binary.
COPY --from=builder /build/quantum-gateway /quantum-gateway

# Internal-only port (never exposed to the host machine).
EXPOSE 8001

# Health check — Docker uses this to determine container readiness.
# The binary starts an HTTP server so we call the /health endpoint.
HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
    CMD ["/quantum-gateway", "--health-check"] || exit 1

ENTRYPOINT ["/quantum-gateway"]
