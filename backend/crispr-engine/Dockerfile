FROM python:3.11-slim AS builder

# ── System deps ───────────────────────────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ libgomp1 curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build
COPY backend/crispr-engine/requirements.txt .

# Install into /install (separate layer for Docker cache)
RUN pip install --upgrade pip \
 && pip install --no-cache-dir --prefix=/install -r requirements.txt

# ── Runtime ───────────────────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Non-root user
RUN groupadd -r txuser && useradd -r -g txuser txuser

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy shared infra package
COPY backend/infra /app/infra

# Copy application code
COPY backend/crispr-engine /app

# Volume mount point for model checkpoints
RUN mkdir -p /data/checkpoints /data/v3_ensemble /data/grna \
 && chown -R txuser:txuser /app /data

# Copy pre-trained checkpoints (if bundled; overridden at runtime by volume mount)
# COPY checkpoints/ /data/checkpoints/

USER txuser

EXPOSE 8002

ENV PORT=8002 \
    DATA_DIR=/data \
    LOG_LEVEL=info \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:8002/api/therapeutic/health || exit 1

CMD ["python", "-m", "uvicorn", "main:app", \
     "--host", "0.0.0.0", "--port", "8002", \
     "--workers", "1", "--log-level", "info"]
