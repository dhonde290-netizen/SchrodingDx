FROM schrodingdx-base:latest

WORKDIR /app

# Install service-specific deps
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Non-root user
RUN useradd --uid 1001 --no-create-home --shell /bin/false mcpuser
USER mcpuser

COPY bioinformatics_mcp_server.py .
COPY http_server.py .

EXPOSE 8004
ENTRYPOINT ["python", "http_server.py"]
