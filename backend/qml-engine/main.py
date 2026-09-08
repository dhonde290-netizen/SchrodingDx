from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from src.qml_engine import run_inference
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("qml.api")

app = FastAPI(title="QML Engine API", version="1.0.0")

class InferenceRequest(BaseModel):
    angular_features: List[float] = Field(..., description="Encoded feature angles")
    n_qubits: int = Field(..., description="Number of qubits")
    encoding_strategy: str = Field(..., description="Encoding strategy (e.g., amplitude)")
    case_type: str = Field(..., description="Routing brain case type (A_classical, B_quantum, C_dual)")
    modality: str = Field(..., description="Data modality (clinical, rna-seq, etc.)")
    model_override: Optional[str] = Field(None, description="Optional override: vqc, qsvm, hqnn, classical")

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "qml-engine"}

@app.post("/api/qml/inference")
def inference_endpoint(req: InferenceRequest) -> Dict[str, Any]:
    try:
        # Note: safe defaults are NOT provided here; 422 will be raised by Pydantic if missing.
        result = run_inference(
            angular_features=req.angular_features,
            n_qubits=req.n_qubits,
            encoding_strategy=req.encoding_strategy,
            case_type=req.case_type,
            modality=req.modality,
            model_override=req.model_override,
        )
        return result
    except Exception as e:
        logger.exception("Inference failed")
        raise HTTPException(status_code=500, detail=str(e))
