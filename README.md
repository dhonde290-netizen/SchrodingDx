# SchrodingDx

SchrodingDx is a Multi-Agent Quantum-Classical Workflow Orchestration Platform. It leverages a LangGraph agentic backend, local PyTorch prediction models, a self-contained Bioinformatics Model Context Protocol (MCP) server, and a Hybrid Quantum Machine Learning (QML) engine for end-to-end diagnostic and gene editing workflows.

---

## 🛠️ Setup & Installation

### 1. Requirements

- **Docker** and **Docker Compose**
- **Git**

### 2. Run the Platform Locally

The platform is fully containerized. To build and start all services locally, run:

```bash
docker compose up -d --build
```

This will launch the following microservices on the internal `crispr-net` Docker network:
- `langgraph-engine` (Port 8000)
- `quantum-gateway` (Port 8001)
- `crispr-engine` (Port 8002)
- `preprocessor` (Port 8003)
- `bioinformatics-mcp` (Port 8004)
- `qpu-abstraction` (Port 8005)
- `qml-engine` (Port 8006)
- `redis-cache` (Port 6379)
- `frontend` (Port 3000)

**Frontend Configuration**: The frontend reads the base API URL from the `VITE_API_URL` environment variable. By default, it communicates with the `langgraph-engine` on `http://localhost:8000`. If running locally, you typically do not need to change this.

You can access the UI at `http://localhost:3000`.

### 3. Auto-Loading the Bioinformatics MCP Server

We have configured a workspace-level configuration. When you open this repository folder in **Antigravity IDE** or **Antigravity 2.0**:
- It will automatically read `.agents/mcp_config.json`.
- It will load the local bioinformatics MCP server from `.agents/mcp/bioinformatics_mcp_server.py`.
- You will see the `bioinformatics` tools directly in the chat panel (`@bioinformatics`).

---

## 🚀 Production Deployment

### Vercel Deprecation & Ingress Requirements

Due to Vercel's strict HTTPS-only rewrite requirements, the legacy `vercel.json` rewrite strategy to HTTP EC2 instances is not supported in production.

For production ingress, it is required to use **NGINX** or **Caddy** as a reverse proxy on Port 443 with Let's Encrypt SSL certificates. The reverse proxy should route API traffic (e.g., `/api/*`) to the `langgraph-engine` and `quantum-gateway` services over HTTPS.

---

## ⚠️ Important Note Regarding Model Weights

Due to large file sizes, the `.ckpt` weights for the V3 Ensemble models are not committed to source control.
To run the pipeline locally with real V3 ensemble predictions instead of fallback heuristics, please download the following files into `backend/langgraph-engine/src/models/v3_ensemble/`:
- `member_1_seed42.ckpt`
- `member_2_seed123.ckpt`
- `member_3_seed777.ckpt`

If these files are not present, the `langgraph_engine.py` orchestrator will gracefully degrade to safe fallbacks.