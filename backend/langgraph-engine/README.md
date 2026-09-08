# langgraph-engine (SchrodingDx Core — Python 3.11 + LangGraph + FastAPI)
**Port:** `:8000` (host-exposed) | **Status:** ✅ Built

The central orchestration brain of SchrodingDx. Runs the 7-node Quantum Disease
Detection State Machine and exposes all API endpoints consumed by the frontend.

## Files
| File | Description |
|------|-------------|
| `Dockerfile` | `python:3.11-slim`, non-root (`lguser`), port 8000 |
| `requirements.txt` | All Python dependencies (LangGraph, PyTorch, PennyLane, FastAPI, Redis) |
| `main.py` | FastAPI entry: `/api/quantum/*`, `/api/therapeutic/*`, SSE streaming |
| `langgraph_qml.py` | 7-node QML state machine (Nodes 1–7) |
| `frontend_config.py` | FastAPI router: specialty config, benchmark data, patient schemas |
| `environment_check.py` | Startup env validator |
| `eval_logo_cv_v3.py` | CV evaluation pipeline for logo/benchmark scoring |
| `install_deps.py` | Dependency installation helper |
| `test_gateway.py` | Integration tests: quantum-gateway → langgraph-engine |
| `test_integration_v3.py` | End-to-end pipeline integration tests |

## Node Pipeline (Nodes 1–7)
| Node | Name | Description |
|------|------|-------------|
| 1 | IngestionAgent | Pydantic v2 quarantine, KNN imputation, Winsorization, angular encoding |
| 2 | MetaRoutingBrain | Clinical profiling, qubit provisioning, ClinVar bypass, routing |
| 3 | QuantumEncodingAgent | Angle embedding / ZZ-Feature Map, QASM generation |
| 4 | HybridExecutionAgent | Telemetry → PennyLane-Lightning local sim or cloud QPU |
| 5 | QXaiAgent | Fast Cq score; lazy parameter-shift gradients on demand |
| 6 | BenchmarkOrchestrator | Classical baselines, dual-track arbitration, Cq ≥ 0.85 gate |
| 7 | CRISPRTherapeuticHandoff | HTTP POST → `SchrodingTx/crispr-engine:8002` |

## Connected Services
- `qml-engine:8005` — QML model serving
- `crispr-engine:8002` — CRISPR Tx handoff (Node 7)
- `redis-cache:6379` — SSE pub/sub + state checkpointing
- `database:5432` — Result persistence
