"""
hybrid_qnn.py ΓÇö Hybrid Quantum Neural Network (HQNN) ΓÇö v2 Roadmap
==================================================================

Architecture (Phase 1 ΓÇö currently a trainable stub in Phase 0):
  Classical Autoencoder  ΓåÆ  PQC Layer (PennyLane TorchLayer)  ΓåÆ  Classical Head

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
  Γöé  Input x Γêê Γä¥Γü┐                                                       Γöé
  Γöé                                                                      Γöé
  Γöé  Classical Encoder:   FC(n ΓåÆ 32) ΓåÆ ReLU ΓåÆ FC(32 ΓåÆ n_qubits)        Γöé
  Γöé       Γåô                                                              Γöé
  Γöé  Quantum PQC Layer:   Strongly Entangling Layers (L=2)              Γöé
  Γöé  (PennyLane TorchLayer ΓÇö differentiable through autograd)           Γöé
  Γöé       Γåô                                                              Γöé
  Γöé  Measurement:  Γƒ¿ZΓ▒╝Γƒ⌐ for j = 0ΓÇªn_qubits-1                          Γöé
  Γöé       Γåô                                                              Γöé
  Γöé  Classical Head:  FC(n_qubits ΓåÆ 16) ΓåÆ ReLU ΓåÆ FC(16 ΓåÆ 1) ΓåÆ Sigmoid  Γöé
  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

Why HQNN for v2?
ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
ΓÇó The classical encoder compresses arbitrary-dimensional inputs (30 WDBC,
  20,530 RNA-seq) into exactly n_qubits angles ΓÇö no manual feature selection.
ΓÇó TorchLayer makes the PQC fully differentiable end-to-end:
  gradients flow from BCE loss ΓåÆ classical head ΓåÆ PQC ΓåÆ classical encoder
  in a single backward() call.
ΓÇó Classical head after measurement allows the model to learn non-linear
  combinations of qubit expectations ΓÇö important when Γƒ¿ZΓ▒╝Γƒ⌐ signals overlap.

Phase 0 status: trainable, but checkpoint not pre-trained.
                Returns VQC result if no checkpoint is available.
"""
from __future__ import annotations

import logging
import math
import os
from typing import Dict, List, Optional

logger = logging.getLogger("qml.hqnn")

try:
    import torch
    import torch.nn as nn
    _TORCH = True
except ImportError:
    _TORCH = False

try:
    import pennylane as qml
    _PENNYLANE = True
except ImportError:
    _PENNYLANE = False

from src.quantum.quantum_confidence import compute_cq, estimate_purity

QB_MAX   = int(os.getenv("QPU_QUBITS_MAX", "12"))
QB_MIN   = int(os.getenv("QPU_QUBITS_MIN", "4"))
CKPT_DIR = os.getenv("VQC_CKPT_DIR", "/data/checkpoints")
DEVICE_STR = os.getenv("PENNYLANE_DEVICE", "lightning.qubit")


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# Classical Encoder & Head
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

class _ClassicalEncoder(nn.Module if _TORCH else object):
    """FC compressor: input_dim ΓåÆ n_qubits (angles for PQC)."""
    def __init__(self, input_dim: int, n_qubits: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(input_dim, 32), nn.ReLU(),
            nn.Linear(32, n_qubits), nn.Tanh(),   # Tanh ΓåÆ bounded in [-1,1] ΓåÆ safe angles
        )

    def forward(self, x):
        return self.net(x) * (math.pi / 2)   # scale to [-╧Ç/2, ╧Ç/2]


class _ClassicalHead(nn.Module if _TORCH else object):
    """FC classifier: n_qubits ΓåÆ P(Malignant)."""
    def __init__(self, n_qubits: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(n_qubits, 16), nn.ReLU(),
            nn.Linear(16, 1), nn.Sigmoid(),
        )

    def forward(self, z):
        return self.net(z).squeeze(-1)


# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ
# HQNNModel
# ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

class HQNNModel:
    """
    Hybrid Quantum Neural Network.
    Phase 0: functional, but uses VQC result if no checkpoint exists.
    Phase 1: trained end-to-end with TorchLayer autograd.
    """

    def __init__(self, input_dim: int = 30, n_qubits: int = 8):
        self.input_dim = input_dim
        self.n_qubits  = min(max(n_qubits, QB_MIN), QB_MAX)
        self._encoder  = None
        self._head     = None
        self._qnode    = None
        self._trained  = False
        self._qlayer   = None   # PennyLane TorchLayer
        self._initialise()

    def _initialise(self):
        if not _TORCH or not _PENNYLANE:
            logger.warning("HQNN: requires both PyTorch and PennyLane.")
            return

        self._encoder = _ClassicalEncoder(self.input_dim, self.n_qubits)
        self._head    = _ClassicalHead(self.n_qubits)

        # Build PQC QNode
        try:
            dev = qml.device(DEVICE_STR, wires=self.n_qubits)
        except Exception:
            dev = qml.device("default.qubit", wires=self.n_qubits)

        n_qubits = self.n_qubits
        n_params = qml.StronglyEntanglingLayers.shape(n_layers=2, n_wires=n_qubits)

        @qml.qnode(dev, interface="torch", diff_method="parameter-shift")
        def pqc_circuit(inputs, weights):
            qml.AngleEmbedding(inputs, wires=range(n_qubits), rotation="Y")
            qml.StronglyEntanglingLayers(weights, wires=range(n_qubits))
            return [qml.expval(qml.PauliZ(i)) for i in range(n_qubits)]

        # Wrap as TorchLayer for end-to-end differentiability
        weight_shapes = {"weights": n_params}
        self._qlayer  = qml.qnn.TorchLayer(pqc_circuit, weight_shapes)

        # Load checkpoint if available
        path = self._ckpt_path()
        if os.path.exists(path):
            try:
                ckpt = torch.load(path, map_location="cpu", weights_only=False)
                self._encoder.load_state_dict(ckpt.get("encoder", {}))
                self._head.load_state_dict(ckpt.get("head", {}))
                self._qlayer.load_state_dict(ckpt.get("qlayer", {}))
                self._trained = True
                logger.info(f"HQNN checkpoint loaded from {path}")
            except Exception as e:
                logger.warning(f"HQNN checkpoint load failed: {e}")
        else:
            logger.info("HQNN: no checkpoint ΓÇö Phase 0 stub (returns VQC result until trained).")

    def _ckpt_path(self) -> str:
        return os.path.join(CKPT_DIR, f"hqnn_{self.n_qubits}q.pt")

    def predict(self, features: List[float]) -> Dict:
        """
        Hybrid inference: Classical Encoder ΓåÆ PQC Layer ΓåÆ Classical Head.
        Falls back to VQC if HQNN not trained.
        """
        if not _TORCH or not _PENNYLANE or not self._trained:
            # Phase 0: delegate to VQC
            from src.quantum.models.vqc_model import VQCModel
            vqc = VQCModel(n_qubits=self.n_qubits)
            r   = vqc.predict(features)
            r["model"] = "HQNNΓåÆVQC_fallback"
            return r

        try:
            self._encoder.eval(); self._head.eval(); self._qlayer.eval()
            x       = torch.tensor(features[:self.input_dim] + [0.0] * self.input_dim,
                                   dtype=torch.float32)[:self.input_dim].unsqueeze(0)
            angles  = self._encoder(x)          # (1, n_qubits)
            z_vals  = self._qlayer(angles)      # (1, n_qubits)
            p_mal   = float(self._head(z_vals).item())
            z_list  = [round(float(z), 4) for z in z_vals.squeeze(0)]
            purity  = estimate_purity(z_list)

            return {
                "model":       "HQNN",
                "p_malignant": round(p_mal, 4),
                "pauli_z":     z_list,
                "purity":      round(purity, 4),
                "cq":          round(compute_cq(purity, z_list), 4),
                "n_qubits":    self.n_qubits,
                "backend":     "TorchLayer+SEL",
            }
        except Exception as e:
            logger.error(f"HQNN predict failed: {e}")
            return {"model": "HQNN_error", "p_malignant": 0.5, "pauli_z": [],
                    "purity": 0.0, "cq": 0.0, "n_qubits": self.n_qubits, "backend": "error"}

    def train(
        self,
        X: List[List[float]],
        y: List[int],
        epochs: int = 30,
        lr: float = 0.005,
    ) -> Dict:
        """End-to-end training: BCE loss through classical head ΓåÆ PQC ΓåÆ encoder."""
        if not _TORCH or not _PENNYLANE or self._qlayer is None:
            return {"error": "HQNN training requires PyTorch + PennyLane"}

        import torch.optim as optim
        all_params = (list(self._encoder.parameters()) +
                      list(self._qlayer.parameters()) +
                      list(self._head.parameters()))
        opt       = optim.Adam(all_params, lr=lr)
        criterion = nn.BCELoss()
        final_loss = 0.0

        for epoch in range(epochs):
            total_loss, correct = 0.0, 0
            for xi, yi in zip(X, y):
                x       = torch.tensor(xi[:self.input_dim] + [0.0]*self.input_dim,
                                       dtype=torch.float32)[:self.input_dim].unsqueeze(0)
                target  = torch.tensor([float(yi)])
                opt.zero_grad()
                angles  = self._encoder(x)
                z_vals  = self._qlayer(angles)
                pred    = self._head(z_vals)
                loss    = criterion(pred, target)
                loss.backward()
                opt.step()
                total_loss += loss.item()
                correct    += int((pred.item() > 0.5) == bool(yi))

            final_loss = total_loss / max(len(X), 1)
            if epoch % 10 == 0 or epoch == epochs - 1:
                logger.info(f"HQNN epoch {epoch+1}/{epochs} "
                            f"loss={final_loss:.4f} acc={correct/max(len(X),1):.4f}")

        # Save
        os.makedirs(CKPT_DIR, exist_ok=True)
        torch.save({
            "encoder": self._encoder.state_dict(),
            "qlayer":  self._qlayer.state_dict(),
            "head":    self._head.state_dict(),
        }, self._ckpt_path())
        self._trained = True
        return {"epochs": epochs, "final_loss": round(final_loss, 6)}
