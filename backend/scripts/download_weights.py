#!/usr/bin/env python3
import os
import sys
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("weight-downloader")

def download_mock_weights():
    """
    Downloads or mocks the missing weights for SchrodingTx models (e.g. v3_ensemble, Repair Outcome models).
    """
    # Get DATA_DIR from environment or default to local path
    data_dir = os.environ.get("DATA_DIR")
    if data_dir:
        weights_dir = os.path.join(data_dir, "v3_ensemble")
        checkpoints_dir = os.path.join(data_dir, "checkpoints")
    else:
        base_dir = os.path.dirname(os.path.abspath(__file__))
        weights_dir = os.path.join(base_dir, "..", "langgraph-engine", "src", "models", "v3_ensemble")
        checkpoints_dir = os.path.join(base_dir, "..", "checkpoints")
        
    os.makedirs(weights_dir, exist_ok=True)
    os.makedirs(checkpoints_dir, exist_ok=True)
    
    weights = [
        ("v3_ensemble_qml.pt", weights_dir),
        ("repair_outcome_predictor.onnx", weights_dir),
        ("crispr_safety_evaluator.pt", weights_dir),
        ("crispr_activity.ckpt", checkpoints_dir),
        ("repair_outcome_best.ckpt", checkpoints_dir)
    ]
    
    for w_name, w_dir in weights:
        w_path = os.path.join(w_dir, w_name)
        if not os.path.exists(w_path):
            logger.info(f"Mocking weight file: {w_path}")
            with open(w_path, 'wb') as f:
                f.write(b"MOCK_WEIGHTS_PLACEHOLDER")
        else:
            logger.info(f"Weight file already exists: {w_path}")

    logger.info("All missing weights have been mocked/downloaded successfully.")

if __name__ == "__main__":
    download_mock_weights()
