"""
off_target_predictor.py — Off-Target Cleavage Prediction Model
===============================================================

Architecture Overview:
    A Transformer-based deep learning model that predicts the probability
    that Cas9 will unintentionally cleave a candidate off-target genomic locus.

    Key design decisions (grounded in our architectural review):

    1. PAIR ALIGNMENT ENCODING (not single sequence):
       Input is the (gRNA, candidate_DNA) PAIR aligned position-by-position.
       Each position encodes: gRNA base, DNA base, mismatch flag, bulge flag.
       This captures the critical seed-region vs. PAM-distal position effects.

    2. EXPANDED VOCABULARY for BULGES:
       Vocabulary = {PAD, A, C, G, T, GAP, N} (size 7).
       A GAP token represents an insertion or deletion (bulge) in either
       the gRNA or DNA strand. This addresses the "Bulge Blindspot" identified
       in our system review.

    3. TRANSFORMER ENCODER (SOTA):
       Multi-Head Self-Attention captures long-range dependencies across all
       23 positions simultaneously. Critical because a mismatch at position 2
       affects the tolerance of a second mismatch at position 18 (non-linear
       interaction that CNNs and RNNs miss).

    4. FOCAL LOSS (Class Imbalance):
       Replaces standard BCELoss. Dynamically down-weights the contribution
       of easy negatives (the overwhelming majority of non-cutting sequences),
       forcing the model to focus on the rare, hard-to-classify true cuts.

    5. XAI ATTENTION HEATMAP OUTPUT:
       forward() returns BOTH the cleavage probability AND the averaged
       attention weight tensor from the final Transformer layer.
       The SafetyAgent sends this heatmap to the LLM (BioMistral/Orchestrator)
       which translates it into a human-readable rejection justification.

    Pipeline position:
        DesignAgent → gRNA candidates
        SafetyAgent → OffTargetPredictor (this model) → aggregate_safety_score
        SafetyAgent → CleavagePredictor (separate model, next step)

Input:
    - gRNA encoded tensor:       [batch, 23] — LongTensor (vocab indices)
    - Candidate DNA tensor:      [batch, 23] — LongTensor (vocab indices)
    - Mismatch flags:            [batch, 23] — FloatTensor (0.0 or 1.0 per position)
    - Bulge flags:               [batch, 23] — FloatTensor (0.0 or 1.0 per position)

Output:
    - cleavage_prob:   [batch]       — Float in [0, 1]
    - attention_map:   [batch, 23]   — Averaged attention weights for XAI heatmap
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
import pytorch_lightning as pl
from typing import Tuple

# ─────────────────────────────────────────────
# Vocabulary Definition
# ─────────────────────────────────────────────

# PAD=0, A=1, C=2, G=3, T=4, GAP=5, N=6
NUCLEOTIDE_VOCAB = {
    "PAD": 0,
    "A":   1,
    "C":   2,
    "G":   3,
    "T":   4,
    "-":   5,   # Gap / Bulge token
    "N":   6,   # Unknown nucleotide
}
VOCAB_SIZE = len(NUCLEOTIDE_VOCAB)  # 7


# ─────────────────────────────────────────────
# Sequence Encoding Utility
# ─────────────────────────────────────────────

def encode_grna_dna_pair(
    grna: str,
    dna: str,
    max_len: int = 23
) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
    """
    Encodes a (gRNA sequence, candidate DNA sequence) alignment pair
    into four tensors ready for the OffTargetPredictor.

    Handles:
      - Standard mismatches (different nucleotide at same position)
      - Bulges: if '-' appears in gRNA or DNA (from Smith-Waterman pre-alignment)
      - Padding: sequences shorter than max_len are right-padded with PAD (0)

    Args:
        grna:    20–23bp gRNA string (e.g., "GAGTCCGAGCAGAAGAAGAANGG")
        dna:     20–23bp candidate DNA string (same length as grna after alignment)
        max_len: Fixed tensor length (default 23 = 20bp guide + 3bp PAM)

    Returns:
        grna_tensor:     [max_len]  — LongTensor of vocab indices
        dna_tensor:      [max_len]  — LongTensor of vocab indices
        mismatch_flags:  [max_len]  — FloatTensor (1.0 = mismatch at this position)
        bulge_flags:     [max_len]  — FloatTensor (1.0 = bulge at this position)
    """
    grna_enc  = []
    dna_enc   = []
    mismatches = []
    bulges     = []

    for i in range(max_len):
        g = grna[i].upper() if i < len(grna) else "PAD"
        d = dna[i].upper()  if i < len(dna)  else "PAD"

        g_idx = NUCLEOTIDE_VOCAB.get(g, NUCLEOTIDE_VOCAB["N"])
        d_idx = NUCLEOTIDE_VOCAB.get(d, NUCLEOTIDE_VOCAB["N"])

        grna_enc.append(g_idx)
        dna_enc.append(d_idx)

        # A bulge is when either strand has a gap character
        is_bulge = 1.0 if (g == "-" or d == "-") else 0.0
        # A mismatch is when the bases differ AND neither is a gap or PAD
        is_mismatch = 1.0 if (g != d and is_bulge == 0.0 and g != "PAD" and d != "PAD") else 0.0

        bulges.append(is_bulge)
        mismatches.append(is_mismatch)

    return (
        torch.tensor(grna_enc,   dtype=torch.long),
        torch.tensor(dna_enc,    dtype=torch.long),
        torch.tensor(mismatches, dtype=torch.float),
        torch.tensor(bulges,     dtype=torch.float),
    )


# ─────────────────────────────────────────────
# Focal Loss (Class Imbalance Mitigation)
# ─────────────────────────────────────────────

class FocalLoss(nn.Module):
    """
    Focal Loss — Lin et al., 2017 (RetinaNet).
    
    Addresses the severe class imbalance in off-target prediction.
    In the genome, for every 1 actual cut there are ~10,000 near-matches
    that do NOT cut. Standard BCE loss is overwhelmed by easy negatives.

    Focal Loss adds a modulating factor (1 - p_t)^gamma that:
      - Reduces loss for well-classified easy examples (gamma > 0)
      - Forces the model to concentrate learning on the rare hard positives

    Args:
        alpha: Weight for the positive (cut) class. Set higher (e.g., 0.75)
               to further compensate for class imbalance.
        gamma: Focusing parameter. gamma=2 is the standard recommended value.
    """
    def __init__(self, alpha: float = 0.75, gamma: float = 2.0):
        super().__init__()
        self.alpha = alpha
        self.gamma = gamma

    def forward(self, predictions: torch.Tensor, targets: torch.Tensor) -> torch.Tensor:
        # Standard binary cross-entropy (element-wise, no reduction)
        bce = F.binary_cross_entropy(predictions, targets, reduction="none")

        # p_t: probability of the TRUE class
        p_t = predictions * targets + (1 - predictions) * (1 - targets)

        # Alpha weighting for positive vs. negative samples
        alpha_t = self.alpha * targets + (1 - self.alpha) * (1 - targets)

        # Focal modulation: down-weight easy examples
        focal_weight = alpha_t * (1 - p_t) ** self.gamma

        return (focal_weight * bce).mean()


# ─────────────────────────────────────────────
# Off-Target Predictor Model
# ─────────────────────────────────────────────

class OffTargetPredictor(pl.LightningModule):
    """
    Transformer-based Off-Target Cleavage Prediction Model.

    Architecture:
        ┌─────────────────────────────────────────────────────┐
        │  gRNA Embedding [batch, 23, embed_dim]              │
        │  DNA  Embedding [batch, 23, embed_dim]              │
        │  Mismatch flags [batch, 23, 1]  (continuous scalar) │
        │  Bulge flags    [batch, 23, 1]  (continuous scalar) │
        └──────────────────────┬──────────────────────────────┘
                               │  Concatenate → [batch, 23, 2*embed_dim + 2]
                               ▼
                        ┌─────────────┐
                        │ Input Proj  │  Linear → [batch, 23, d_model]
                        └──────┬──────┘
                               │
                        ┌──────▼──────┐
                        │  Positional │  Learnable [1, 23, d_model]
                        │  Encoding   │
                        └──────┬──────┘
                               │
                   ┌───────────▼────────────┐
                   │  Transformer Encoder   │  n_layers × MultiHeadSelfAttention
                   │  (n_heads, d_model)    │  + FeedForward + LayerNorm
                   └───────────┬────────────┘
                               │  [batch, 23, d_model]
                               ▼
                    ┌──────────────────────┐
                    │  Global Avg Pool     │  → [batch, d_model]
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │  MLP Head            │  d_model → 64 → 1
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │  Sigmoid Output      │  → cleavage_prob ∈ [0, 1]
                    └──────────────────────┘
                    
                    XAI Output: attention_map [batch, 23]
                    (Averaged across all heads in the final Transformer layer)
    """

    def __init__(
        self,
        vocab_size:  int   = VOCAB_SIZE,  # 7
        embed_dim:   int   = 64,
        d_model:     int   = 128,
        n_heads:     int   = 4,
        n_layers:    int   = 4,
        max_len:     int   = 23,
        dropout:     float = 0.1,
        focal_alpha: float = 0.75,
        focal_gamma: float = 2.0,
        lr:          float = 1e-4,
    ):
        super().__init__()
        self.save_hyperparameters()
        self.max_len = max_len
        self.lr = lr

        # ── Embedding Layers ──────────────────────────────
        # Separate embeddings for gRNA and DNA to allow the model to
        # learn strand-specific nucleotide representations.
        self.grna_embedding = nn.Embedding(
            num_embeddings=vocab_size,
            embedding_dim=embed_dim,
            padding_idx=NUCLEOTIDE_VOCAB["PAD"]
        )
        self.dna_embedding = nn.Embedding(
            num_embeddings=vocab_size,
            embedding_dim=embed_dim,
            padding_idx=NUCLEOTIDE_VOCAB["PAD"]
        )

        # ── Input Projection ──────────────────────────────
        # Maps concatenated features [gRNA_emb | DNA_emb | mismatch | bulge]
        # (2*embed_dim + 2) → d_model
        self.input_proj = nn.Linear(2 * embed_dim + 2, d_model)

        # ── Learnable Positional Encoding ─────────────────
        # Position encodes the critical seed-region (positions 17-20 near PAM)
        # vs. PAM-distal (positions 1-5) distinction.
        self.pos_encoding = nn.Parameter(torch.randn(1, max_len, d_model))

        # ── Transformer Encoder ───────────────────────────
        # n_layers stacked TransformerEncoderLayers.
        # We use batch_first=True for cleaner [batch, seq, features] convention.
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model,
            nhead=n_heads,
            dim_feedforward=d_model * 4,  # Standard 4x expansion
            dropout=dropout,
            batch_first=True,
            norm_first=True,              # Pre-norm (more stable training)
        )
        self.transformer = nn.TransformerEncoder(
            encoder_layer=encoder_layer,
            num_layers=n_layers,
            enable_nested_tensor=False,   # Required to expose attention weights
        )

        # ── MLP Classification Head ───────────────────────
        self.fc1     = nn.Linear(d_model, 64)
        self.dropout = nn.Dropout(dropout)
        self.fc2     = nn.Linear(64, 1)
        self.sigmoid = nn.Sigmoid()
        self.relu    = nn.ReLU()

        # ── Loss Function ─────────────────────────────────
        self.loss_fn = FocalLoss(alpha=focal_alpha, gamma=focal_gamma)

        # ── Attention Storage (for XAI) ───────────────────
        # We register a hook to capture attention weights from the
        # final TransformerEncoderLayer during forward pass.
        self._attention_weights = None
        self._register_attention_hook()

    def _register_attention_hook(self):
        """
        Registers a forward hook on the self-attention module of the
        final TransformerEncoderLayer to capture attention weights for XAI.
        
        The hook stores the attention output before it is passed through
        the rest of the layer, giving us the raw [batch, n_heads, seq, seq]
        attention matrix.
        """
        final_layer = self.transformer.layers[-1]

        def hook_fn(module, input, output):
            # output is a tuple: (attn_output, attn_weights) when need_weights=True
            # We store it on the instance for retrieval after forward()
            if isinstance(output, tuple) and len(output) == 2:
                self._attention_weights = output[1]  # [batch, n_heads, seq, seq]

        # Hook onto the self-attention sublayer of the final encoder layer
        final_layer.self_attn.register_forward_hook(hook_fn)

    def forward(
        self,
        grna_tokens:     torch.Tensor,  # [batch, 23] LongTensor
        dna_tokens:      torch.Tensor,  # [batch, 23] LongTensor
        mismatch_flags:  torch.Tensor,  # [batch, 23] FloatTensor
        bulge_flags:     torch.Tensor,  # [batch, 23] FloatTensor
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        """
        Forward pass.

        Returns:
            cleavage_prob:  [batch]      — Probability of off-target cleavage [0, 1]
            attention_map:  [batch, 23]  — Per-position XAI heatmap weights (sum to 1)
        """
        # ── 1. Embed both strands ─────────────────────────
        grna_emb = self.grna_embedding(grna_tokens)   # [batch, 23, embed_dim]
        dna_emb  = self.dna_embedding(dna_tokens)     # [batch, 23, embed_dim]

        # ── 2. Concatenate all features per position ──────
        # Shape: [batch, 23, 2*embed_dim + 2]
        mismatch_flags = mismatch_flags.unsqueeze(-1)  # [batch, 23, 1]
        bulge_flags    = bulge_flags.unsqueeze(-1)     # [batch, 23, 1]

        x = torch.cat([grna_emb, dna_emb, mismatch_flags, bulge_flags], dim=-1)

        # ── 3. Project to d_model + add positional encoding ──
        x = self.input_proj(x)          # [batch, 23, d_model]
        x = x + self.pos_encoding       # Broadcast positional info

        # ── 4. Transformer Encoder ────────────────────────
        # We need need_weights=True in self_attn to capture XAI weights via hook.
        # The hook registered in __init__ captures them automatically.
        x = self.transformer(x)         # [batch, 23, d_model]

        # ── 5. Build XAI Attention Map ────────────────────
        # Average attention weights across all heads, then average the
        # query dimension → gives per-position "importance" weight.
        if self._attention_weights is not None:
            # _attention_weights: [batch, n_heads, seq, seq]
            # Average across heads → [batch, seq, seq]
            attn_avg = self._attention_weights.mean(dim=1)
            # Average across query positions → [batch, seq]
            # Each position's weight = how much OTHER positions attend TO it
            attention_map = attn_avg.mean(dim=1)
            # Normalize to [0, 1] range for interpretability
            attention_map = attention_map / (attention_map.sum(dim=-1, keepdim=True) + 1e-8)
        else:
            # Fallback: uniform weights (should not occur in practice)
            attention_map = torch.ones(x.size(0), self.max_len, device=x.device) / self.max_len

        # ── 6. Global Average Pooling ─────────────────────
        x = x.mean(dim=1)               # [batch, d_model]

        # ── 7. MLP Head → Cleavage Probability ───────────
        x = self.relu(self.fc1(x))
        x = self.dropout(x)
        x = self.fc2(x)
        cleavage_prob = self.sigmoid(x).squeeze(-1)  # [batch]

        return cleavage_prob, attention_map

    # ─────────────────────────────────────────────
    # PyTorch Lightning Training Steps
    # ─────────────────────────────────────────────

    def training_step(self, batch, batch_idx):
        grna, dna, mismatches, bulges, labels = batch
        preds, _ = self(grna, dna, mismatches, bulges)
        loss = self.loss_fn(preds, labels.float())
        self.log("train_loss", loss, prog_bar=True, on_step=True, on_epoch=True)
        return loss

    def validation_step(self, batch, batch_idx):
        grna, dna, mismatches, bulges, labels = batch
        preds, attn = self(grna, dna, mismatches, bulges)
        loss = self.loss_fn(preds, labels.float())

        # Precision-Recall AUC proxy via threshold-based F1 at 0.5
        predicted_labels = (preds > 0.5).long()
        tp = ((predicted_labels == 1) & (labels == 1)).sum().float()
        fp = ((predicted_labels == 1) & (labels == 0)).sum().float()
        fn = ((predicted_labels == 0) & (labels == 1)).sum().float()

        precision = tp / (tp + fp + 1e-8)
        recall    = tp / (tp + fn + 1e-8)
        f1        = 2 * precision * recall / (precision + recall + 1e-8)

        self.log("val_loss",      loss,      prog_bar=True)
        self.log("val_precision", precision, prog_bar=True)
        self.log("val_recall",    recall,    prog_bar=True)
        self.log("val_f1",        f1,        prog_bar=True)
        return loss

    def configure_optimizers(self):
        # AdamW with weight decay for regularization
        optimizer = torch.optim.AdamW(
            self.parameters(),
            lr=self.lr,
            weight_decay=1e-4
        )
        # Cosine annealing scheduler — smooth LR decay over training
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
            optimizer,
            T_max=20,
            eta_min=1e-6
        )
        return {
            "optimizer": optimizer,
            "lr_scheduler": {
                "scheduler": scheduler,
                "interval": "epoch",
            }
        }


# ─────────────────────────────────────────────
# Inference Utility (for SafetyAgent gRPC stub)
# ─────────────────────────────────────────────

@torch.no_grad()
def predict_batch(
    model:           OffTargetPredictor,
    grna_sequence:   str,
    candidate_dnas:  list[str],
    device:          str = "cpu"
) -> list[dict]:
    """
    Batch inference utility used by the SafetyAgent's call_pytorch_inference tool.
    
    Takes one gRNA and a list of candidate off-target DNA sequences (output of
    the Cas-OFFinder heuristic filter), runs them all through the model in a
    single batched forward pass, and returns structured results with XAI heatmaps.

    Args:
        model:           Loaded OffTargetPredictor instance (from .ckpt)
        grna_sequence:   The 20–23bp gRNA string
        candidate_dnas:  List of candidate DNA strings (pre-aligned with gaps for bulges)
        device:          "cpu" or "cuda"

    Returns:
        List of dicts, one per candidate:
        {
            "dna_sequence":       str,
            "cleavage_probability": float,
            "attention_heatmap":  list[float],  ← per-position XAI weights (length 23)
            "n_mismatches":       int,
            "n_bulges":           int,
        }
    """
    model.eval()
    model.to(device)

    # Encode all pairs
    grna_batch, dna_batch, mm_batch, bulge_batch = [], [], [], []
    mismatch_counts, bulge_counts = [], []

    for dna in candidate_dnas:
        g_t, d_t, mm_t, b_t = encode_grna_dna_pair(grna_sequence, dna)
        grna_batch.append(g_t)
        dna_batch.append(d_t)
        mm_batch.append(mm_t)
        bulge_batch.append(b_t)
        mismatch_counts.append(int(mm_t.sum().item()))
        bulge_counts.append(int(b_t.sum().item()))

    # Stack into tensors
    grna_tensor = torch.stack(grna_batch).to(device)
    dna_tensor  = torch.stack(dna_batch).to(device)
    mm_tensor   = torch.stack(mm_batch).to(device)
    b_tensor    = torch.stack(bulge_batch).to(device)

    # Single GPU forward pass (dynamic batching done by Triton in production)
    probs, attn_maps = model(grna_tensor, dna_tensor, mm_tensor, b_tensor)

    results = []
    for i, dna in enumerate(candidate_dnas):
        results.append({
            "dna_sequence":           dna,
            "cleavage_probability":   round(probs[i].item(), 6),
            "attention_heatmap":      attn_maps[i].cpu().tolist(),
            "n_mismatches":           mismatch_counts[i],
            "n_bulges":               bulge_counts[i],
        })

    return results
