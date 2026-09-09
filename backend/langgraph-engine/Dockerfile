FROM schrodingdx-base:latest

WORKDIR /app

# Install service-specific deps. (PyTorch and NumPy are already in the base image)
COPY backend/langgraph-engine/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source
COPY backend/langgraph-engine/ .
COPY public/config.json ./config.json

# Expose standard port
EXPOSE 8000

# Create non-root user
RUN useradd -m -s /bin/bash lguser && chown -R lguser:lguser /app

USER lguser

# Run server
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
