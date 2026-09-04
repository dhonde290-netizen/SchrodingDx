# ─────────────────────────────────────────────────────────────────────────────
# bioinformatics-mcp — Dockerfile
#
# Multi-stage build:
#   Stage 1 (builder): pip install all dependencies into an isolated prefix
#   Stage 2 (runtime): python:3.11-slim + only the installed packages
#
# Final image: ~350 MB
#   python:3.11-slim base   ~50 MB
#   biopython               ~80 MB
#   scikit-learn + numpy    ~100 MB
#   xgboost                 ~80 MB
#   pennylane (core only)   ~30 MB
#   fastapi + uvicorn       ~10 MB
#
# Security:
#   - Runs as non-root user 'mcpuser' (UID 1001)
#   - No compiler toolchain in runtime image
#   - Internal-only port :8004 — never exposed to host
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: builder ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt


# ── Stage 2: runtime ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

# Non-root user
RUN useradd --uid 1001 --no-create-home --shell /bin/false mcpuser

# Copy installed packages from builder
COPY --from=builder /install /usr/local

WORKDIR /app

# Copy both server files — http_server.py wraps bioinformatics_mcp_server.py
COPY bioinformatics_mcp_server.py .
COPY http_server.py .

# Shared volume mount for genomic data (FASTA files, QASM, circuit SVGs)
VOLUME ["/data"]

ENV PYTHONPATH=/app \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MCP_PORT=8004 \
    LOG_LEVEL=info \
    DATA_DIR=/data

USER mcpuser

# Internal port — only reachable within crispr-net
EXPOSE 8004

# Docker HEALTHCHECK — used by compose depends_on conditions
HEALTHCHECK --interval=10s --timeout=5s --retries=3 --start-period=15s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8004/health')"

# Start the HTTP server (container mode)
# The stdio server (local IDE mode) is launched directly by mcp_config.json
CMD ["python", "http_server.py"]
