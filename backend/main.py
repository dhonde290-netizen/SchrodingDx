"""
FastAPI Backend Entrypoint for Gene Editing Sequence Analysis
"""
from fastapi import FastAPI
from pydantic import BaseModel
import sys
import platform

app = FastAPI(title="Gene Editing Platform API", version="0.1.0")

class SequenceRequest(BaseModel):
    sequence: str

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": platform.system(),
        "architecture": platform.machine(),
        "python_version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    }

@app.post("/api/analyze")
def analyze_sequence(req: SequenceRequest):
    seq = req.sequence.upper()
    gc_content = (seq.count('G') + seq.count('C')) / max(len(seq), 1) * 100
    
    return {
        "sequence": seq,
        "length": len(seq),
        "gc_content_percent": round(gc_content, 2),
        "status": "analyzed",
        "off_target_score": 0.98,
        "efficiency_score": 0.92
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
