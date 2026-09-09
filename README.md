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

### Vercel Deployment & API Rewrites

The frontend is configured for deployment on Vercel. To ensure proper routing to the backend services (which run on AWS EC2), the API calls are made using relative paths (`/api/...`) instead of absolute URLs. 

A `vercel.json` file is placed at the root of the frontend to rewrite these API paths to the target EC2 IP address:

```json
{
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "http://13.233.102.149:8002/api/$1"
    }
  ]
}
```

This bypasses CORS issues by proxying traffic through Vercel directly to the EC2 backend on port 8002.

**Deployment Steps:**
1. Commit the `vercel.json` configuration and the relative path updates in `src/`.
2. Push to `main`.
3. Vercel will automatically redeploy the Vite frontend.

---

## ⚠️ Important Note Regarding Model Weights

Due to large file sizes, the `.ckpt` weights for the V3 Ensemble models are not committed to source control.
To run the pipeline locally with real V3 ensemble predictions instead of fallback heuristics, please download the following files into `backend/langgraph-engine/src/models/v3_ensemble/`:
- `member_1_seed42.ckpt`
- `member_2_seed123.ckpt`
- `member_3_seed777.ckpt`

If these files are not present, the `langgraph_engine.py` orchestrator will gracefully degrade to safe fallbacks.