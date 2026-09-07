# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: Builder — install dependencies
# ─────────────────────────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder

WORKDIR /build

# System deps for NumPy compilation (pre-built wheels don't need gcc, but torch does)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ \
    && rm -rf /var/lib/apt/lists/*

# Install deps into a prefix that we'll copy (keeps final image clean)
COPY requirements.txt .
RUN pip install --prefix=/install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    -r requirements.txt

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: Runtime — lean python:3.11-slim + no build tools
# ─────────────────────────────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy source code
COPY main.py .
COPY src/ ./src/

# Non-root user — created BEFORE setting ownership
RUN adduser --disabled-password --gecos "" appuser \
 && chown -R appuser:appuser /app

# Standard Python container flags
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

# Internal-only service — no host exposure
EXPOSE 8003

USER appuser

# Health check — Docker Compose waits for this before starting dependents
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8003/health')" \
    || exit 1

ENTRYPOINT ["python", "main.py"]
