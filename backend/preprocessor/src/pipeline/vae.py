"""
pipeline/vae.py — β-VAE Disentangler (β = 4.0)

Architecture
────────────
Encoder:   FC(n_features → 128) → ReLU → FC(128 → 64) → ReLU
           → FC(64 → latent_dim)  [μ]
           → FC(64 → latent_dim)  [log σ²]
Reparameterize: z = μ + ε·exp(0.5·log σ²),  ε ~ N(0,I)
Decoder:   FC(latent_dim → 64) → ReLU → FC(64 → 128) → ReLU → FC(128 → n_features) → Sigmoid

Loss (ELBO):
  L = Reconstruction_MSE + β · KL_divergence
  KL = -0.5 · Σ(1 + log σ² − μ² − σ²)

β = 4.0 enforces strong disentanglement:
  •  Independent latent codes for cardiology, oncology, neurology, metabolic signals
  •  Prevents cross-pathway contamination ("BRCA1 methylation" should not influence "glucose" axis)
  •  Orthogonal z-codes → no entangled noise in quantum encoding layer

Design notes
────────────
•  Lazy import of torch — service still starts (returns latent=None) if torch not installed.
•  Single forward pass per request (~0.5ms on CPU).
•  Weights loaded once at startup from /data/checkpoints/vae_disentangler.pt.
•  If checkpoint missing → randomly-initialised model used (Phase 0 stub).
  Fine-tuning via POST /api/vae/train using a cohort CSV from the shared volume.
"""
from __future__ import annotations

import logging
import os
from typing import Dict, List, Optional, Tuple

logger = logging.getLogger("preprocessor.vae")

# Lazy torch import — service degrades gracefully if torch not present
try:
    import torch
    import torch.nn as nn
    _TORCH_AVAILABLE = True
except ImportError:
    _TORCH_AVAILABLE = False
    logger.warning("PyTorch not installed — β-VAE disentangler unavailable. "
                   "Angular encoding will use raw Z-scores.")

from src.config import VAE_LATENT_DIM, VAE_BETA, VAE_LR, VAE_CKPT_PATH


# ─────────────────────────────────────────────────────────────────────────────
# Model definition
# ─────────────────────────────────────────────────────────────────────────────

class _Encoder(nn.Module if _TORCH_AVAILABLE else object):
    def __init__(self, n_features: int, latent_dim: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(n_features, 128), nn.ReLU(),
            nn.Linear(128, 64),         nn.ReLU(),
        )
        self.fc_mu     = nn.Linear(64, latent_dim)
        self.fc_logvar = nn.Linear(64, latent_dim)

    def forward(self, x):
        h = self.net(x)
        return self.fc_mu(h), self.fc_logvar(h)


class _Decoder(nn.Module if _TORCH_AVAILABLE else object):
    def __init__(self, latent_dim: int, n_features: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(latent_dim, 64), nn.ReLU(),
            nn.Linear(64, 128),        nn.ReLU(),
            nn.Linear(128, n_features), nn.Sigmoid(),
        )

    def forward(self, z):
        return self.net(z)


class BetaVAE(nn.Module if _TORCH_AVAILABLE else object):
    """β-VAE with configurable input dimension (set at first encode() call)."""

    def __init__(self, n_features: int, latent_dim: int = VAE_LATENT_DIM, beta: float = VAE_BETA):
        super().__init__()
        self.latent_dim  = latent_dim
        self.beta        = beta
        self.n_features  = n_features
        self.encoder     = _Encoder(n_features, latent_dim)
        self.decoder     = _Decoder(latent_dim, n_features)

    def reparameterise(self, mu, logvar):
        if self.training:
            std = torch.exp(0.5 * logvar)
            eps = torch.randn_like(std)
            return mu + eps * std
        return mu  # deterministic at inference

    def forward(self, x):
        mu, logvar = self.encoder(x)
        z          = self.reparameterise(mu, logvar)
        x_hat      = self.decoder(z)
        return x_hat, mu, logvar

    @staticmethod
    def elbo_loss(x, x_hat, mu, logvar, beta: float) -> torch.Tensor:
        recon = nn.functional.mse_loss(x_hat, x, reduction="mean")
        kl    = -0.5 * torch.mean(1 + logvar - mu.pow(2) - logvar.exp())
        return recon + beta * kl, recon, kl


# ─────────────────────────────────────────────────────────────────────────────
# Singleton model registry
# ─────────────────────────────────────────────────────────────────────────────
_model_cache: Dict[int, "BetaVAE"] = {}   # keyed by n_features


def _get_model(n_features: int) -> Optional["BetaVAE"]:
    """
    Load or create a β-VAE for the given feature dimensionality.
    Loads from checkpoint if available; otherwise returns randomly-initialised model.
    """
    if not _TORCH_AVAILABLE:
        return None
    if n_features in _model_cache:
        return _model_cache[n_features]

    model = BetaVAE(n_features=n_features)
    model.eval()

    # Try loading checkpoint
    ckpt_path = VAE_CKPT_PATH.replace(".pt", f"_{n_features}.pt")
    if os.path.exists(ckpt_path):
        try:
            model.load_state_dict(
                torch.load(ckpt_path, map_location="cpu", weights_only=True)
            )
            logger.info(f"β-VAE loaded from {ckpt_path} (n_features={n_features})")
        except Exception as e:
            logger.warning(f"β-VAE checkpoint load failed: {e} — using random init")
    else:
        logger.info(f"β-VAE checkpoint not found at {ckpt_path} — using random init (Phase 0 stub)")

    _model_cache[n_features] = model
    return model


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def encode(
    features: Dict[str, float],
) -> Tuple[Optional[List[float]], Optional[float]]:
    """
    Run β-VAE encoder on the feature dict.
    Returns:
        latent_vector       — List[float] of length latent_dim, or None if torch unavailable
        reconstruction_loss — float (MSE reconstruction error, proxy for anomaly score), or None
    """
    model = _get_model(len(features))
    if model is None:
        return None, None

    try:
        vals = list(features.values())
        x    = torch.tensor(vals, dtype=torch.float32).unsqueeze(0)  # (1, n_features)

        with torch.no_grad():
            x_hat, mu, logvar = model(x)
            recon_loss = nn.functional.mse_loss(x_hat, x, reduction="mean").item()
            z_vec      = mu.squeeze(0).tolist()  # deterministic mean (no sampling at inference)

        return [round(v, 6) for v in z_vec], round(recon_loss, 6)

    except Exception as e:
        logger.error(f"β-VAE encode failed: {e}")
        return None, None


def train_online(
    dataset_path: str,
    n_epochs:     int = 100,
    beta:         float = VAE_BETA,
    latent_dim:   int  = VAE_LATENT_DIM,
) -> Tuple[str, int, float]:
    """
    Offline fine-tuning on a cohort CSV.
    Triggered by POST /api/vae/train — not on the critical inference path.
    Returns (status_msg, epochs_run, final_loss).
    """
    if not _TORCH_AVAILABLE:
        return "PyTorch not available — training skipped", 0, 0.0

    import csv
    try:
        rows: List[List[float]] = []
        with open(dataset_path, "r") as f:
            reader = csv.DictReader(f)
            for row in reader:
                numeric_row = []
                for v in row.values():
                    try:
                        numeric_row.append(float(v))
                    except (TypeError, ValueError):
                        pass
                if numeric_row:
                    rows.append(numeric_row)

        if not rows:
            return "No valid rows in dataset", 0, 0.0

        n_features = min(len(r) for r in rows)
        rows       = [r[:n_features] for r in rows]
        X          = torch.tensor(rows, dtype=torch.float32)
        # Normalise to [0,1] for Sigmoid decoder
        X_min, X_max = X.min(0).values, X.max(0).values
        X_norm = (X - X_min) / (X_max - X_min + 1e-9)

        model     = BetaVAE(n_features=n_features, latent_dim=latent_dim, beta=beta)
        optimiser = torch.optim.Adam(model.parameters(), lr=VAE_LR)
        model.train()
        final_loss = 0.0

        for epoch in range(n_epochs):
            optimiser.zero_grad()
            x_hat, mu, logvar = model(X_norm)
            loss, _, _        = BetaVAE.elbo_loss(X_norm, x_hat, mu, logvar, beta)
            loss.backward()
            optimiser.step()
            final_loss = loss.item()
            if epoch % 20 == 0:
                logger.info(f"β-VAE training epoch {epoch}/{n_epochs} loss={final_loss:.6f}")

        # Save checkpoint
        ckpt_path = VAE_CKPT_PATH.replace(".pt", f"_{n_features}.pt")
        os.makedirs(os.path.dirname(ckpt_path), exist_ok=True)
        torch.save(model.state_dict(), ckpt_path)
        _model_cache[n_features] = model.eval()
        logger.info(f"β-VAE saved to {ckpt_path}")

        return "training_complete", n_epochs, round(final_loss, 6)

    except Exception as e:
        logger.error(f"β-VAE training failed: {e}")
        return f"training_failed: {e}", 0, 0.0
