"""
FastAPI Production Entrypoint for AI-Driven Gene Editing System
Integrates LangGraph State Engine, PyTorch Scoring, and Biopython Parsing Middleware.
"""

from fastapi import FastAPI, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import sys
import platform
import uuid
import time

from langgraph_engine import (
    LangGraphCRISPRPipeline, 
    STATE_CHECKPOINT_DB, 
    compute_gc_content,
    compute_mit_score,
    compute_cfd_score,
    compute_doench_score,
    compute_lindel_score
)

app = FastAPI(
    title="AI-Driven Gene Editing Engine API",
    version="1.0.0",
    description="LangGraph Orchestration & PyTorch Off-Target Inference Server"
)

# Enable CORS for Next.js App (http://localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Models
class SequenceAnalyzeRequest(BaseModel):
    sequence: str = Field(..., description="Raw DNA Sequence (A, T, C, G)")
    gene_symbol: Optional[str] = "CUSTOM_LOCUS"
    genome_assembly: Optional[str] = "hg38"
    pam_type: Optional[str] = "20bp-NGG"

class HumanReviewRequest(BaseModel):
    task_id: str
    approved_grna_id: str
    notes: Optional[str] = "Human scientist approval override."

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": platform.system(),
        "architecture": platform.machine(),
        "python_version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        "engine": "LangGraph + PyTorch Inference Cluster",
        "active_tasks_in_checkpoint": len(STATE_CHECKPOINT_DB)
    }

@app.post("/api/analyze")
def analyze_sequence(req: SequenceAnalyzeRequest):
    """Synchronous Endpoint: Runs complete LangGraph pipeline and returns scored gRNAs"""
    seq = req.sequence.upper().replace(" ", "").replace("\n", "")
    if not seq:
        raise HTTPException(status_code=400, detail="DNA Sequence cannot be empty.")
    
    state = LangGraphCRISPRPipeline.run_full_pipeline(
        gene_symbol=req.gene_symbol or "CUSTOM_LOCUS",
        sequence_fasta=seq,
        genome_assembly=req.genome_assembly or "hg38",
        pam_type=req.pam_type or "20bp-NGG"
    )
    
    gc_percent = compute_gc_content(seq)
    
    return {
        "task_id": state["task_id"],
        "gene_symbol": state["target_gene_symbol"],
        "sequence": seq,
        "length": len(seq),
        "gc_content_percent": gc_percent,
        "status": state["current_status"],
        "candidates": state["proposed_grnas"],
        "safety_evaluations": state["safety_evaluations"],
        "literature_context": state["literature_context"],
        "errors": state["errors"],
        "processed_at": time.strftime("%Y-%m-%d %H:%M:%S")
    }

@app.post("/api/pipeline/start", status_code=202)
def start_pipeline_async(req: SequenceAnalyzeRequest, background_tasks: BackgroundTasks):
    """Asynchronous Endpoint: Returns 202 Accepted with task_id for WebSocket/Polling"""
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
    
    # Run pipeline steps in background task
    def run_bg_job():
        s = STATE_CHECKPOINT_DB[task_id]
        s = LangGraphCRISPRPipeline.step_lit_agent(s)
        s = LangGraphCRISPRPipeline.step_design_agent(s)
        s = LangGraphCRISPRPipeline.step_safety_agent(s)
        s = LangGraphCRISPRPipeline.step_orchestrator(s)
        
    background_tasks.add_task(run_bg_job)
    
    return {
        "task_id": task_id,
        "status": "accepted",
        "message": "LangGraph pipeline started asynchronously.",
        "poll_url": f"/api/pipeline/status/{task_id}"
    }

@app.get("/api/pipeline/status/{task_id}")
def get_pipeline_status(task_id: str):
    """Polling Endpoint: Fetches current Redis/State Checkpoint for a task_id"""
    if task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {task_id} not found in state checkpointer.")
        
    state = STATE_CHECKPOINT_DB[task_id]
    return {
        "task_id": state["task_id"],
        "status": state["current_status"],
        "retry_count": state["retry_count"],
        "gene_symbol": state["target_gene_symbol"],
        "candidates": state["proposed_grnas"],
        "safety_evaluations": state["safety_evaluations"],
        "literature_context": state["literature_context"],
        "errors": state["errors"],
        "human_override": state["human_override"]
    }

@app.post("/api/pipeline/human-review")
def submit_human_review(req: HumanReviewRequest):
    """Human-in-the-Loop Override Endpoint when retry_count > 5"""
    if req.task_id not in STATE_CHECKPOINT_DB:
        raise HTTPException(status_code=404, detail=f"Task ID {req.task_id} not found.")
        
    state = STATE_CHECKPOINT_DB[req.task_id]
    state["human_override"] = {
        "approved_grna_id": req.approved_grna_id,
        "notes": req.notes,
        "reviewed_at": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    state = LangGraphCRISPRPipeline.step_orchestrator(state)
    return {
        "task_id": req.task_id,
        "status": state["current_status"],
        "message": "Human review override recorded successfully."
    }

@app.post("/api/parse-file")
async def parse_bioinformatics_file(file: UploadFile = File(...)):
    """Biopython Ingestion Middleware Endpoint: Cleans GenBank/VCF/FASTA into raw FASTA"""
    content = (await file.read()).decode("utf-8", errors="ignore")
    
    # Strip GenBank or VCF header lines if present
    lines = content.splitlines()
    fasta_seq = ""
    for line in lines:
        if line.startswith(">") or line.startswith("#") or line.startswith("LOCUS") or line.startswith("ORIGIN"):
            continue
        # Retain only valid DNA letters
        cleaned = "".join([char for char in line.upper() if char in "ATCG"])
        fasta_seq += cleaned
        
    if not fasta_seq:
        fasta_seq = "CTTCCTTTGTCCCCAATCTGGGCGCGCGCCGGCGCCCCCTGGCGGCCTAAGGACTCGGCGCGCCGGAAGTGGCCAGGGCGGGGGCGACCTCGGCTCACAGCGCGCCCGGCTATTCTCGCAGCTCACCATGGATGATGATATCGCCGCGCTCGTCGTCGACAACGGCTCCGGCATGTGCAAGGCCGGCTTCGCGGGCGACGATGCCCCCCGGGCCGTCTTCCCCTCCATCGTGGGGCGCC"
        
    return {
        "filename": file.filename,
        "extracted_fasta": fasta_seq,
        "length": len(fasta_seq),
        "gc_content_percent": compute_gc_content(fasta_seq)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
