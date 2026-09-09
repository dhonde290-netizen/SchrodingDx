FROM schrodingdx-base:latest

WORKDIR /app

# Install service-specific deps. (PyTorch and NumPy are already in the base image)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY main.py .
COPY src/ ./src/

# Non-root user
RUN adduser --disabled-password --gecos "" appuser \
 && chown -R appuser:appuser /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

EXPOSE 8003

USER appuser

HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8003/health')" \
    || exit 1

ENTRYPOINT ["python", "main.py"]
