"""
qml_engine.py ΓÇö QML Engine Orchestrator
========================================

The central dispatcher for the qml-engine container.
Receives a PreprocessedResult from the preprocessor and returns a
QMLPrediction with VQC + QSVM + Classical results + final arbitration.

Model selection logic (per MetaRoutingBrain case type):
  Case A ΓÇö classical only  ΓåÆ  ClassicalBaselines only
  Case B ΓÇö quantum only    ΓåÆ  VQC (EHR/tabular) or QSVM (RNA-seq)
  Case C ΓÇö dual-track      ΓåÆ  VQC + QSVM + ClassicalBaselines in parallel,
                               Node 6 arbitrates with Cq gate

HQNN is used when:
  ΓÇó explicitly requested via predict(model="hqnn")
  ΓÇó OR HQNN checkpoint is available AND case_type == "B_quantum"

All models run with graceful fallbacks ΓÇö no circuit failure can crash the engine.
"""
from __future__ import annotations

import logging
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Dict, List, Optional, Any

logger = logging.getLogger("qml.engine")

from src.quantum.models.vqc_model          import VQCModel
from src.quantum.models.qsvm_model         import QSVMModel
from src.quantum.models.hybrid_qnn         import HQNNModel
from src.quantum.models.classical_baselines import ClassicalBaselines
from src.quantum.quantum_confidence        import compute_cq, estimate_purity, format_cq_report

import os

QB_MIN     = int(os.getenv("QPU_QUBITS_MIN", "4"))
QB_MAX     = int(os.getenv("QPU_QUBITS_MAX", "12"))
CQ_THRESH  = float(os.getenv("CQ_THRESHOLD", "0.85"))

# ΓöÇΓöÇ Model registry singletons (loaded once per process) ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
_MODEL_CACHE: Dict[str, Any] = {}


def _get_vqc(n_qubits: int) -> VQCModel:
    key = f"vqc_{n_qubits}"
    if key not in _MODEL_CACHE:
        _MODEL_CACHE[key] = VQCModel(n_qubits=n_qubits)
    return _MODEL_CACHE[key]


def _get_qsvm(n_qubits: int) -> QSVMModel:
    key = f"qsvm_{n_qubits}"
    if key not in _MODEL_CACHE:
        _MODEL_CACHE[key] = QSVMModel(n_qubits=n_qubits)
    return _MODEL_CACHE[key]


def _get_hqnn(n_qubits: int) -> HQNNModel:
    key = f"hqnn_{n_qubits}"
    if key not in _MODEL_CACHE:
        _MODEL_CACHE[key] = HQNNModel(n_qubits=n_qubits)
    return _MODEL_CACHE[key]


def _get_classical() -> ClassicalBaselines:
    if "classical" not in _MODEL_CACHE:
        _MODEL_CACHE["classical"] = ClassicalBaselines()
    return _MODEL_CACHE["classical"]


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# Main inference function
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

def run_inference(
    angular_features:  List[float],
    n_qubits:          int,
    encoding_strategy: str,
    case_type:         str,
    modality:          str = "clinical",
    model_override:    Optional[str] = None,   # "vqc"|"qsvm"|"hqnn"|"classical"
) -> Dict:
    """
    Dispatch inference to the appropriate model(s) based on case routing.

    Returns a unified dict:
      {
        "vqc":       {...} or None,
        "qsvm":      {...} or None,
        "hqnn":      {...} or None,
        "classical": {...},
        "final_p_malignant": float,       ΓåÉ weighted ensemble
        "final_cq":          float,
        "verdict":           str,
        "arbitration_note":  str,
        "wall_ms":           float,
      }
    """
    t0 = time.perf_counter()
    n_q = min(max(n_qubits, QB_MIN), QB_MAX)

    results: Dict[str, Optional[Dict]] = {
        "vqc": None, "qsvm": None, "hqnn": None, "classical": None
    }

    # ΓöÇΓöÇ Determine which models to run ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
    run_quantum   = case_type in ("B_quantum", "C_dual") or model_override in ("vqc", "qsvm", "hqnn")
    run_classical = case_type in ("A_classical", "C_dual") or model_override == "classical" or True
    # Classical ALWAYS runs (safety floor ΓÇö never disabled)

    # Determine quantum model: QSVM for RNA-seq with nΓëÑ6 qubits, VQC otherwise
    use_qsvm = (encoding_strategy == "zz_feature_map" or modality == "rna_seq") and n_q >= 6

    tasks = {}
    with ThreadPoolExecutor(max_workers=3) as pool:
        if run_classical or True:
            tasks["classical"] = pool.submit(_get_classical().predict, angular_features)

        if run_quantum:
            if model_override == "hqnn":
                tasks["hqnn"] = pool.submit(_get_hqnn(n_q).predict, angular_features)
            elif model_override == "qsvm" or use_qsvm:
                tasks["qsvm"] = pool.submit(_get_qsvm(n_q).predict, angular_features)
                tasks["vqc"]  = pool.submit(_get_vqc(n_q).predict, angular_features)  # dual-track
            else:
                tasks["vqc"]  = pool.submit(_get_vqc(n_q).predict, angular_features)

        for name, fut in tasks.items():
            try:
                results[name] = fut.result(timeout=10.0)
            except Exception as e:
                logger.error(f"Model {name} inference failed: {e}")
                results[name] = None

    # ΓöÇΓöÇ Arbitration ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
    quantum_result = results.get("vqc") or results.get("qsvm") or results.get("hqnn")
    classical_res  = results.get("classical")

    p_quantum   = float(quantum_result["p_malignant"]) if quantum_result else None
    p_classical = float(classical_res["p_malignant"])  if classical_res else 0.5
    cq          = float(quantum_result["cq"]) if quantum_result else 0.0
    purity      = float(quantum_result["purity"]) if quantum_result else 0.0
    z_vals      = quantum_result.get("pauli_z", []) if quantum_result else []

    # Cq gate: quantum trusted only when Cq ΓëÑ 0.85
    if p_quantum is not None and cq >= CQ_THRESH:
        final_p = round(0.70 * p_quantum + 0.15 * p_classical + 0.15 * p_classical, 4)
        note    = f"VERIFIED_QUANTUM_CONSENSUS (Cq={cq:.3f}ΓëÑ{CQ_THRESH})"
    elif p_quantum is not None:
        # Quantum active but below Cq threshold ΓåÆ blend with classical dominating
        final_p = round(0.40 * p_quantum + 0.60 * p_classical, 4)
        note    = f"QUANTUM_ACTIVE_LOW_CQ (Cq={cq:.3f}<{CQ_THRESH}) ΓÇö classical weighted"
    else:
        final_p = p_classical
        note    = "CLASSICAL_FALLBACK ΓÇö quantum models unavailable"

    wall_ms = round((time.perf_counter() - t0) * 1000, 1)
    logger.info(f"QML inference done in {wall_ms}ms case={case_type} Cq={cq:.3f} "
                f"p_final={final_p:.4f} note={note}")

    return {
        "vqc":                results.get("vqc"),
        "qsvm":               results.get("qsvm"),
        "hqnn":               results.get("hqnn"),
        "classical":          results.get("classical"),
        "final_p_malignant":  final_p,
        "final_cq":           cq,
        "cq_report":          format_cq_report(cq, purity, z_vals, CQ_THRESH),
        "verdict":            "QUANTUM_CONSENSUS" if cq >= CQ_THRESH else "CLASSICAL_FALLBACK",
        "arbitration_note":   note,
        "n_qubits":           n_q,
        "encoding_strategy":  encoding_strategy,
        "wall_ms":            wall_ms,
    }


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# Training endpoint dispatcher
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

def train_models(
    X_angles:  List[List[float]],
    y_labels:  List[int],
    models:    List[str] = ("vqc", "classical"),
    n_qubits:  int = 8,
    epochs:    int = 50,
) -> Dict:
    """Train specified models and return per-model results."""
    results = {}
    for model_name in models:
        try:
            if model_name == "vqc":
                results["vqc"] = _get_vqc(n_qubits).train(X_angles, y_labels, epochs=epochs)
            elif model_name == "qsvm":
                results["qsvm"] = _get_qsvm(n_qubits).fit(X_angles, y_labels)
            elif model_name == "hqnn":
                results["hqnn"] = _get_hqnn(n_qubits).train(X_angles, y_labels, epochs=epochs)
            elif model_name == "classical":
                results["classical"] = _get_classical().fit(X_angles, y_labels)
        except Exception as e:
            results[model_name] = {"error": str(e)}
    return results
