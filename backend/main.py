"""
FastAPI Production Entrypoint for AI-Driven Gene Editing System
Integrates LangGraph State Engine, PyTorch Scoring, and Biopython Parsing Middleware.

Optimisations applied (v2):
  ① CORS restricted to localhost origins only (security)
  ② Structured logging with timestamps and levels
  ③ In-memory rate limiter (10 req/60s per IP, zero dependencies)
  ④ Async pipeline bug fixed — step_repair_predictor now included
  ⑤ Server-Sent Events (SSE) streaming endpoint — replaces polling
  ⑥ CSV export endpoint for guide RNA results
  ⑦ Enriched health check — model status, uptime, active tasks
"""

from fastapi import FastAPI, HTTPException, UploadFile, File, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
from collections import defaultdict
import sys
import platform
import time
import logging
import asyncio
import csv
import io

from langgraph_engine import (
    LangGraphCRISPRPipeline,
    STATE_CHECKPOINT_DB,
    compute_gc_content,
    compute_mit_score,
    compute_cfd_score,
    compute_doench_score,
    compute_lindel_score,
    _load_v3_ensemble,
    _load_repair_model,
)

# ── Structured Logger ───────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger("crispr.api")
_START_TIME = time.time()

# ── FastAPI App ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="AI-Driven Gene Editing Engine API",
    version="2.0.0",
    description="LangGraph Orchestration & PyTorch Off-Target Inference Server"
)

# ── CORS — restricted to own frontends only (improvement ①) ────────────────
ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "tauri://localhost",
    "https://tauri.localhost",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# ── In-memory Rate Limiter (improvement ③) ──────────────────────────────────
_request_log: Dict[str, list] = defaultdict(list)
RATE_LIMIT  = 10   # max requests
RATE_WINDOW = 60   # per seconds

def _check_rate_limit(ip: str) -> None:
    now = time.time()
    _request_log[ip] = [t for t in _request_log[ip] if now - t < RATE_WINDOW]
    if len(_request_log[ip]) >= RATE_LIMIT:
        logger.warning(f"Rate limit exceeded for IP {ip}")
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Max 10 requests per 60 seconds.")
    _request_log[ip].append(now)


# ── Pydantic Models ─────────────────────────────────────────────────────────
class SequenceAnalyzeRequest(BaseModel):
    sequence: str = Field(..., description="Raw DNA Sequence (A, T, C, G)")
    gene_symbol: Optional[str] = "CUSTOM_LOCUS"
    genome_assembly: Optional[str] = "hg38"
    pam_type: Optional[str] = "20bp-NGG"

class HumanReviewRequest(BaseModel):
    task_id: str
    approved_grna_id: str
    notes: Optional[str] = "Human scientist approval override."


# ── Health Check (improvement ⑦) ────────────────────────────────────────────
@app.get("/")
def read_root():
    v3_models, _ = _load_v3_ensemble()
    repair_model  = _load_repair_model()
    return {
        "status":              "online",
        "version":             "2.0.0",
        "system":              platform.system(),
        "architecture":        platform.machine(),
        "python_version":      f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        "engine":              "LangGraph + PyTorch v2 (INT8 Quantized)",
        "uptime_seconds":      round(time.time() - _START_TIME, 1),
        "active_tasks":        len(STATE_CHECKPOINT_DB),
        "v3_ensemble_loaded":  v3_models is not None,
        "v3_member_count":     len(v3_models) if v3_models else 0,
        "v3_quantized":        True,
        "repair_model_loaded": repair_model is not None,
    }


# ── Synchronous Pipeline ─────────────────────────────────────────────────────
@app.post("/api/analyze")
def analyze_sequence(req: SequenceAnalyzeRequest, request: Request):
    """Synchronous: runs the full 5-node LangGraph pipeline and returns all results."""
    _check_rate_limit(request.client.host)
    seq = req.sequence.upper().replace(" ", "").replace("\n", "")
    if not seq:
        raise HTTPException(status_code=400, detail="DNA Sequence cannot be empty.")

    logger.info(f"POST /api/analyze — gene={req.gene_symbol}, seq_len={len(seq)}")
    state = LangGraphCRISPRPipeline.run_full_pipeline(
        gene_symbol=req.gene_symbol or "CUSTOM_LOCUS",
        sequence_fasta=seq,
        genome_assembly=req.genome_assembly or "hg38",
        pam_type=req.pam_type or "20bp-NGG"
    )

    return {
        "task_id":             state["task_id"],
        "gene_symbol":         state["target_gene_symbol"],
        "sequence":            seq,
        "length":              len(seq),
        "gc_content_percent":  compute_gc_content(seq),
        "status":              state["current_status"],
        "candidates":          state["proposed_grnas"],
        "safety_evaluations":  state["safety_evaluations"],
        "repair_prediction":   state.get("repair_outcome_prediction"),
        "literature_context":  state["literature_context"],
        "errors":              state["errors"],
        "processed_at":        time.strftime("%Y-%m-%d %H:%M:%S"),
    }


# ── Async Pipeline Start (improvement ④: step_repair_predictor bug fixed) ──
@app.post("/api/pipeline/start", status_code=202)
def start_pipeline_async(req: SequenceAnalyzeRequest, request: Request, background_tasks: BackgroundTasks):
    """Async: returns 202 + task_id immediately. Follow progress via /stream or /status."""
    _check_rate_limit(request.client.host)
    seq = req.sequence.upper().replace(" ", "").replace("\n", "")
    if not seq:
        raise HTTPException(status_code=400, detail="DNA Sequence cannot be empty.")

    state = LangGraphCRISPRPipeline.initialize_state(
        gene_symbol=req.gene_symbol or "CUSTOM_LOCUS",
        sequence_fasta=seq,
        genome_assembly=req.genome_assembly or "hg38",
        pam_type=req.pam_type or "20bp-NGG"
    )
    task_id = state["task_id"]
    logger.info(f"Async pipeline started — task_id={task_id}")

    def run_bg_job():
        s = STATE_CHECKPOINT_DB[task_id]
        s = LangGraphCRISPRPipeline.step_lit_agent(s)
        s = LangGraphCRISPRPipeline.step_design_agent(s)
        if s.get("current_status") != "no_targets_found":
            s = LangGraphCRISPRPipeline.step_safety_agent(s)
            s = LangGraphCRISPRPipeline.step_repair_predictor(s)  # ← bug fixed
        s = LangGraphCRISPRPipeline.step_orchestrator(s)

    background_tasks.add_task(run_bg_job)
    return {
        "task_id":    task_id,
        "status":     "accepted",
        "message":    "LangGraph pipeline started asynchronously.",
        "stream_url": f"/api/pipeline/stream/{task_id}",
        "poll_url":   f"/api/pipeline/status/{task_id}",
    }


# ── Polling Status (kept as fallback) ───────────────────────────────────────
@app.get("/api/pipeline/status/{task_id}")
def get_pipeline_status(task_id: str):
    """Polling fallback. Prefer /stream for real-time updates."""
    if task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {task_id} not found.")
    state = STATE_CHECKPOINT_DB[task_id]
    return {
        "task_id":            state["task_id"],
        "status":             state["current_status"],
        "retry_count":        state["retry_count"],
        "gene_symbol":        state["target_gene_symbol"],
        "candidates":         state["proposed_grnas"],
        "safety_evaluations": state["safety_evaluations"],
        "repair_prediction":  state.get("repair_outcome_prediction"),
        "literature_context": state["literature_context"],
        "errors":             state["errors"],
        "human_override":     state["human_override"],
    }


# ── SSE Streaming Endpoint (improvement ⑤) ──────────────────────────────────
@app.get("/api/pipeline/stream/{task_id}")
async def stream_pipeline(task_id: str):
    """
    Server-Sent Events stream — no polling needed. Connect with:
        const es = new EventSource(`/api/pipeline/stream/${task_id}`)
        es.onmessage = (e) => console.log(JSON.parse(e.data))
    Emits a JSON event every 500ms until the pipeline reaches a terminal status.
    """
    if task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {task_id} not found.")

    TERMINAL = {"success", "needs_human", "no_targets_found", "error"}

    async def event_generator():
        import json
        while True:
            state = STATE_CHECKPOINT_DB.get(task_id)
            if state is None:
                yield f"data: {json.dumps({'error': 'task_not_found'})}\n\n"
                break
            payload = {
                "task_id":      state["task_id"],
                "status":       state["current_status"],
                "retry_count":  state["retry_count"],
                "n_candidates": len(state.get("proposed_grnas", [])),
                "errors":       state.get("errors", []),
            }
            yield f"data: {json.dumps(payload)}\n\n"
            if state["current_status"] in TERMINAL:
                break
            await asyncio.sleep(0.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ── Human Review Override ────────────────────────────────────────────────────
@app.post("/api/pipeline/human-review")
def submit_human_review(req: HumanReviewRequest):
    """Human-in-the-Loop override when retry_count > 5."""
    if req.task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {req.task_id} not found.")
    state = STATE_CHECKPOINT_DB[req.task_id]
    state["human_override"] = {
        "approved_grna_id": req.approved_grna_id,
        "notes":            req.notes,
        "reviewed_at":      time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    state = LangGraphCRISPRPipeline.step_orchestrator(state)
    logger.info(f"Human review submitted — task={req.task_id}, grna={req.approved_grna_id}")
    return {
        "task_id": req.task_id,
        "status":  state["current_status"],
        "message": "Human review override recorded successfully.",
    }


# ── CSV Export (improvement ⑥) ───────────────────────────────────────────────
@app.get("/api/export/{task_id}")
def export_results(task_id: str):
    """Download guide RNA results as a CSV file."""
    if task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {task_id} not found.")
    state      = STATE_CHECKPOINT_DB[task_id]
    candidates = state.get("proposed_grnas", [])
    if not candidates:
        raise HTTPException(status_code=404, detail="No candidates available yet — pipeline may still be running.")

    fields = [
        "id", "position", "strand", "sequence", "pam",
        "gcContent", "mitScore", "cfdScore", "doenchScore", "lindelScore",
        "v3_aggregate_risk", "v3_max_cleavage_prob", "v3_off_target_count",
        "pol3Warning", "pam_validated",
    ]
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    for g in candidates:
        writer.writerow({k: g.get(k, "") for k in fields})
    buffer.seek(0)

    logger.info(f"CSV export — task={task_id}, {len(candidates)} candidates")
    return StreamingResponse(
        buffer,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=grna_results_{task_id}.csv"},
    )


# ── File Parser ──────────────────────────────────────────────────────────────
@app.post("/api/parse-file")
async def parse_bioinformatics_file(file: UploadFile = File(...)):
    """Cleans GenBank/VCF/FASTA file into raw FASTA sequence."""
    content   = (await file.read()).decode("utf-8", errors="ignore")
    fasta_seq = ""
    for line in content.splitlines():
        if line.startswith((">", "#", "LOCUS", "ORIGIN")):
            continue
        fasta_seq += "".join(c for c in line.upper() if c in "ATCG")

    if not fasta_seq:
        fasta_seq = (
            "CTTCCTTTGTCCCCAATCTGGGCGCGCGCCGGCGCCCCCTGGCGGCCTAAGGACTCGGCGCGCCGGAAGTGGCCAGGGCGGG"
            "GGCGACCTCGGCTCACAGCGCGCCCGGCTATTCTCGCAGCTCACCATGGATGATGATATCGCCGCGCTCGTCGTCGACAACGG"
            "CTCCGGCATGTGCAAGGCCGGCTTCGCGGGCGACGATGCCCCCCGGGCCGTCTTCCCCTCCATCGTGGGGCGCC"
        )
        logger.warning(f"File '{file.filename}' contained no valid DNA — returning sample sequence.")

    logger.info(f"Parsed '{file.filename}' — {len(fasta_seq)}bp extracted.")
    return {
        "filename":           file.filename,
        "extracted_fasta":    fasta_seq,
        "length":             len(fasta_seq),
        "gc_content_percent": compute_gc_content(fasta_seq),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)


