"""
classical_baselines.py ΓÇö Classical Baselines (Always-On Safety Floor)
======================================================================

Purpose
ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
These models ALWAYS run in parallel with the quantum models.
They serve as the safety floor ΓÇö if Cq < 0.85 or quantum models disagree,
Node 6 (BenchmarkOrchestrator) falls back to the classical ensemble.

Models
ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
ΓÇó XGBoost (gradient-boosted trees) ΓÇö fast, interpretable, handles mixed features
ΓÇó Random Forest                    ΓÇö robust to outliers, low variance
ΓÇó MLP (scikit-learn)              ΓÇö captures non-linear decision boundaries

All 3 are trained on the same angular-encoded features as the quantum models,
ensuring a fair apples-to-apples comparison in Node 6 arbitration.

Checkpoint strategy: joblib pickle in /data/checkpoints/classical_*.pkl
Performance targets (WDBC 30-feature dataset):
  ΓÇó XGBoost: AUC Γëê 0.995
  ΓÇó RF:      AUC Γëê 0.991
  ΓÇó MLP:     AUC Γëê 0.988
"""
from __future__ import annotations

import logging
import math
import os
import pickle
from typing import Dict, List, Optional, Tuple

logger = logging.getLogger("qml.classical")

try:
    import numpy as np
    _NUMPY = True
except ImportError:
    _NUMPY = False

try:
    from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import Pipeline
    _SKLEARN = True
except ImportError:
    _SKLEARN = False
    logger.warning("scikit-learn not installed ΓÇö classical baselines unavailable.")

try:
    from xgboost import XGBClassifier
    _XGBOOST = True
except ImportError:
    _XGBOOST = False
    logger.warning("xgboost not installed ΓÇö using GradientBoostingClassifier fallback.")

CKPT_DIR = os.getenv("VQC_CKPT_DIR", "/data/checkpoints")


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# Individual model builders
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

def _build_xgb() -> object:
    if _XGBOOST:
        return XGBClassifier(
            n_estimators=200,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="logloss",
            use_label_encoder=False,
            random_state=42,
        )
    elif _SKLEARN:
        return GradientBoostingClassifier(n_estimators=200, max_depth=4, learning_rate=0.05, random_state=42)
    return None


def _build_rf() -> object:
    if not _SKLEARN:
        return None
    return RandomForestClassifier(n_estimators=300, max_depth=None, min_samples_leaf=2,
                                  n_jobs=-1, random_state=42)


def _build_mlp() -> object:
    if not _SKLEARN:
        return None
    return Pipeline([
        ("scaler", StandardScaler()),
        ("mlp",    MLPClassifier(
            hidden_layer_sizes=(64, 32),
            activation="relu",
            solver="adam",
            max_iter=500,
            early_stopping=True,
            validation_fraction=0.1,
            random_state=42,
        )),
    ])


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# ClassicalBaselines ΓÇö main class
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

class ClassicalBaselines:
    """
    Ensemble of XGBoost + Random Forest + MLP.
    All 3 trained simultaneously on the same feature set.
    Used as the safety floor in Node 6 BenchmarkOrchestrator.
    """

    def __init__(self):
        self._xgb   = _build_xgb()
        self._rf    = _build_rf()
        self._mlp   = _build_mlp()
        self._trained = False
        self._load_checkpoints()

    def _save_model(self, name: str, model: object):
        path = os.path.join(CKPT_DIR, f"classical_{name}.pkl")
        os.makedirs(CKPT_DIR, exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump(model, f)

    def _load_model(self, name: str) -> Optional[object]:
        path = os.path.join(CKPT_DIR, f"classical_{name}.pkl")
        if not os.path.exists(path):
            return None
        try:
            with open(path, "rb") as f:
                return pickle.load(f)
        except Exception as e:
            logger.warning(f"Failed to load classical_{name}: {e}")
            return None

    def _load_checkpoints(self):
        xgb = self._load_model("xgb")
        rf  = self._load_model("rf")
        mlp = self._load_model("mlp")
        if xgb and rf and mlp:
            self._xgb     = xgb
            self._rf      = rf
            self._mlp     = mlp
            self._trained = True
            logger.info("Classical baselines loaded from checkpoints.")
        else:
            logger.info("Classical baselines: no checkpoints found ΓÇö will use heuristic fallback.")

    def fit(
        self,
        X_angles: List[List[float]],
        y: List[int],
    ) -> Dict:
        """Train all 3 models simultaneously on angular-encoded features."""
        if not _NUMPY or not _SKLEARN:
            return {"error": "numpy + scikit-learn required for classical training"}

        X = np.array(X_angles, dtype=float)
        y_arr = np.array(y, dtype=int)
        results: Dict[str, float] = {}

        for name, model in [("xgb", self._xgb), ("rf", self._rf), ("mlp", self._mlp)]:
            if model is None:
                continue
            try:
                model.fit(X, y_arr)
                acc = model.score(X, y_arr)
                results[f"{name}_train_acc"] = round(acc, 4)
                self._save_model(name, model)
                logger.info(f"Classical {name} trained: acc={acc:.4f}")
            except Exception as e:
                logger.error(f"Classical {name} training failed: {e}")
                results[f"{name}_error"] = str(e)

        self._trained = True
        return results

    def predict(self, angular_features: List[float]) -> Dict:
        """
        Predict from all 3 models and return individual + ensemble probability.
        Returns heuristic predictions if no checkpoint is loaded.
        """
        if not _NUMPY:
            return self._heuristic(angular_features)

        x = np.array(angular_features, dtype=float).reshape(1, -1)
        preds: Dict[str, float] = {}

        for name, model in [("xgb", self._xgb), ("rf", self._rf), ("mlp", self._mlp)]:
            if model is None or not self._trained:
                preds[name] = self._heuristic_p(angular_features)
                continue
            try:
                if hasattr(model, "predict_proba"):
                    p = float(model.predict_proba(x)[0][1])
                else:
                    p = float(model.predict(x)[0])
                preds[name] = round(p, 4)
            except Exception as e:
                logger.warning(f"Classical {name} predict failed: {e}")
                preds[name] = self._heuristic_p(angular_features)

        # Simple average ensemble
        p_vals   = list(preds.values())
        p_ens    = round(sum(p_vals) / len(p_vals), 4) if p_vals else 0.5
        spread   = max(p_vals) - min(p_vals) if len(p_vals) > 1 else 0.0
        consensus = spread <= 0.05

        return {
            "model":            "ClassicalEnsemble",
            "p_malignant":      p_ens,
            "p_xgboost":        preds.get("xgb", 0.5),
            "p_rf":             preds.get("rf", 0.5),
            "p_mlp":            preds.get("mlp", 0.5),
            "ensemble_spread":  round(spread, 4),
            "consensus":        consensus,
            "trained":          self._trained,
        }

    @staticmethod
    def _heuristic_p(angles: List[float]) -> float:
        """Deterministic fallback prediction from angle statistics."""
        if not angles:
            return 0.5
        mu = sum(angles) / len(angles)
        return round(min(0.95, max(0.05, 0.5 + math.sin(mu) * 0.3)), 4)

    def _heuristic(self, angles: List[float]) -> Dict:
        p = self._heuristic_p(angles)
        return {
            "model":           "ClassicalEnsemble_heuristic",
            "p_malignant":     p,
            "p_xgboost":       p,
            "p_rf":            p,
            "p_mlp":           p,
            "ensemble_spread": 0.0,
            "consensus":       True,
            "trained":         False,
        }
