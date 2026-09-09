FROM schrodingdx-base:latest

# Create non-root user
RUN groupadd -r txuser && useradd -r -g txuser txuser

WORKDIR /app

# Install service-specific deps
COPY backend/crispr-engine/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/infra /app/infra
COPY backend/crispr-engine /app

# Volume mount point for model checkpoints
VOLUME ["/app/checkpoints"]

# Environment variables
ENV PYTHONUNBUFFERED=1
ENV PORT=8002

EXPOSE 8002

# Secure ownership
RUN chown -R txuser:txuser /app
USER txuser

# Healthcheck
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8002/health')" || exit 1

# Start the CRISPR Tx Engine
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8002", "--workers", "2"]
