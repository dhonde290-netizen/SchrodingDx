import os
import json
import logging
from fastapi import APIRouter

logger = logging.getLogger(__name__)

router = APIRouter()

CONFIG_PATH = os.environ.get("FRONTEND_CONFIG_PATH", "../../public/config.json")

PIPELINE_NODES = [
    "Ingestion",
    "Quantum Feature Embedding",
    "VQC Ensemble",
    "Error Mitigation",
    "Consensus Validation",
    "CRISPR Sequence Generation",
    "Final Report"
]

def load_specialties():
    # Attempt to read from FRONTEND_CONFIG_PATH (default to public/config.json in repo root)
    path = CONFIG_PATH
    # If not found at root, check inside docker container context if mapped
    if not os.path.exists(path):
        path = "config.json"
        
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data.get("specialties", {})
        except Exception as e:
            logger.error(f"Failed to load specialties from {path}: {e}")
    else:
        logger.warning(f"Config file {path} not found. Returning empty specialties.")
    return {}

@router.get("/api/frontend-config")
async def get_frontend_config():
    return {
        "specialties": load_specialties(),
        "pipelineNodesSpec": PIPELINE_NODES
    }
