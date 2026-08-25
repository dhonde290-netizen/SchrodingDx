"""
eval_logo_cv_v3.py — Fast LOGO-CV + Temperature Calibration + Config Save
=========================================================================

Skipped by server restart during main training run. This script:
  1. Runs Leave-One-gRNA-Out Cross-Validation (fast mode: starts from
     pre-trained member_1 weights, fine-tunes per fold only)
  2. Calibrates temperature on held-out data
  3. Saves ensemble_config.pkl with all results
"""
import sys, os, pickle
sys.path.insert(0, os.path.dirname(__file__))

import torch
import numpy as np
import pytorch_lightning as pl
from torch.utils.data import DataLoader
from sklearn.metrics import roc_auc_score, roc_curve, average_precision_score

from src.models.off_target_predictor_v3 import OffTargetPredictorV3
from src.data.off_target_dataset import OffTargetDataset

REAL_CSV      = r"src\data\published_benchmark.csv"
ENSEMBLE_DIR  = r"src\models\v3_ensemble"
BASE_CKPT     = os.path.join(ENSEMBLE_DIR, "member_1_seed42.ckpt")   # pretrained base
SEEDS         = [42, 123, 777]

# ── Load real data ────────────────────────────────────────────────
real_ds = OffTargetDataset(csv_path=REAL_CSV)
gRNA_ids = list(dict.fromkeys(real_ds.grnas))   # unique gRNAs (order-preserving)

print(f"\n  Real benchmark : {len(real_ds)} samples | {len(gRNA_ids)} unique gRNAs")
print(f"  Base checkpoint: {BASE_CKPT}\n")

# ── Helper: load base model ───────────────────────────────────────
def load_base():
    m = OffTargetPredictorV3(lr=2e-4)
    m.load_state_dict(torch.load(BASE_CKPT, map_location="cpu", weights_only=True))
    return m


def finetune_fold(model, train_ds, n_epochs=20):
    loader = DataLoader(train_ds, batch_size=16, shuffle=True, num_workers=0)
    trainer = pl.Trainer(
        max_epochs=n_epochs,
        enable_progress_bar=False,
        logger=False,
        enable_checkpointing=False,
        gradient_clip_val=0.5,
        accelerator="auto",
    )
    trainer.fit(model, loader)
    return model


def evaluate(model, ds):
    loader = DataLoader(ds, batch_size=32, shuffle=False, num_workers=0)
    model.eval()
    probs, labs = [], []
    with torch.no_grad():
        for g, d, mm, b, l in loader:
            p, _ = model(g, d, mm, b)
            probs.extend(p.numpy())
            labs.extend(l.numpy())
    return np.array(probs), np.array(labs)


# ══════════════════════════════════════════════════════════════════
# Phase 1: Leave-One-gRNA-Out Cross-Validation
# ══════════════════════════════════════════════════════════════════
print("=" * 55)
print("  Phase 1: Leave-One-gRNA-Out CV (fast mode)")
print("=" * 55)

logo_results = {}
pl.seed_everything(42)

for held_out in gRNA_ids:
    train_idx = [i for i, g in enumerate(real_ds.grnas) if g != held_out]
    test_idx  = [i for i, g in enumerate(real_ds.grnas) if g == held_out]

    if len(test_idx) < 2:
        continue
    test_labels = [real_ds.labels[i] for i in test_idx]
    if len(set(test_labels)) < 2:
        print(f"  Skipped {held_out[:20]:<20} (only one class in test fold)")
        continue

    train_ds = OffTargetDataset(
        grnas  = [real_ds.grnas[i]  for i in train_idx],
        dnas   = [real_ds.dnas[i]   for i in train_idx],
        labels = [real_ds.labels[i] for i in train_idx],
    )
    test_ds = OffTargetDataset(
        grnas  = [real_ds.grnas[i]  for i in test_idx],
        dnas   = [real_ds.dnas[i]   for i in test_idx],
        labels = [real_ds.labels[i] for i in test_idx],
    )

    # Start from pre-trained base, fine-tune on fold's training set
    fold_model = load_base()
    fold_model = finetune_fold(fold_model, train_ds, n_epochs=20)

    fold_probs, fold_labs = evaluate(fold_model, test_ds)
    try:
        auc = roc_auc_score(fold_labs, fold_probs)
    except Exception:
        auc = 0.5
    logo_results[held_out] = {"auc": auc, "n": len(test_idx)}
    print(f"  {held_out[:22]:<22}  n={len(test_idx):2d}  AUC={auc:.3f}")
    del fold_model

mean_logo = float(np.mean([v["auc"] for v in logo_results.values()]))
print(f"\n  Mean LOGO-CV AUC : {mean_logo:.4f}  (honest generalization estimate)\n")


# ══════════════════════════════════════════════════════════════════
# Phase 2: Temperature Calibration on Ensemble
# ══════════════════════════════════════════════════════════════════
print("=" * 55)
print("  Phase 2: Temperature Calibration")
print("=" * 55)

# Load all 3 ensemble members
ensemble_models = []
for i, seed in enumerate(SEEDS):
    m = OffTargetPredictorV3()
    m.load_state_dict(torch.load(
        os.path.join(ENSEMBLE_DIR, f"member_{i+1}_seed{seed}.ckpt"),
        map_location="cpu", weights_only=True
    ))
    m.eval()
    ensemble_models.append(m)

full_loader = DataLoader(real_ds, batch_size=32, shuffle=False, num_workers=0)

# Collect raw logits (before temperature) and labels
all_logits_list = [[] for _ in SEEDS]
all_labels = []

with torch.no_grad():
    for g, d, mm, b, l in full_loader:
        for j, m in enumerate(ensemble_models):
            # Get raw logit (undo sigmoid then undo temperature)
            prob, _ = m(g, d, mm, b)
            # prob = sigmoid(logit / T) → logit = T * logit_raw
            # Since T ≈ 1 after training, we use log-odds as approximation
            logit = torch.log(prob.clamp(1e-6, 1 - 1e-6) / (1 - prob.clamp(1e-6, 1 - 1e-6)))
            all_logits_list[j].extend(logit.numpy())
        all_labels.extend(l.numpy())

labs = np.array(all_labels)
mean_logits = np.mean([np.array(lgs) for lgs in all_logits_list], axis=0)

# Optimize temperature T to minimize NLL on this data
# (In production this would be done on a separate calibration set)
best_T, best_nll = 1.0, float("inf")
for T in np.arange(0.3, 3.0, 0.05):
    probs_cal = 1 / (1 + np.exp(-mean_logits / T))
    nll = -np.mean(labs * np.log(probs_cal + 1e-8) + (1 - labs) * np.log(1 - probs_cal + 1e-8))
    if nll < best_nll:
        best_nll, best_T = nll, T

calibrated_probs = 1 / (1 + np.exp(-mean_logits / best_T))
cal_auc = roc_auc_score(labs, calibrated_probs)
fpr, tpr, thresholds = roc_curve(labs, calibrated_probs)
best_thresh = float(thresholds[np.argmax(tpr - fpr)])

print(f"  Optimal temperature : T = {best_T:.2f}")
print(f"  Calibrated ROC-AUC  : {cal_auc:.4f}")
print(f"  Optimal threshold   : {best_thresh:.3f}")

# Per-member AUC
member_aucs = {}
for i, seed in enumerate(SEEDS):
    member_probs = 1 / (1 + np.exp(-np.array(all_logits_list[i]) / best_T))
    member_aucs[f"member_{i+1}_seed{seed}"] = round(roc_auc_score(labs, member_probs), 4)
    print(f"  Member {i+1} (seed={seed}) calibrated AUC: {member_aucs[f'member_{i+1}_seed{seed}']:.4f}")


# ══════════════════════════════════════════════════════════════════
# Phase 3: Save ensemble_config.pkl
# ══════════════════════════════════════════════════════════════════
config = {
    "ensemble_seeds"           : SEEDS,
    "optimal_threshold"        : round(best_thresh, 4),
    "calibration_temperature"  : round(best_T, 3),
    "ensemble_roc_auc"         : round(cal_auc, 4),
    "mean_logo_cv_auc"         : round(mean_logo, 4),
    "logo_cv_per_grna"         : logo_results,
    "member_calibrated_aucs"   : member_aucs,
    "n_real_samples"           : len(real_ds),
    "n_unique_grnas"           : len(gRNA_ids),
}
config_path = os.path.join(ENSEMBLE_DIR, "ensemble_config.pkl")
with open(config_path, "wb") as f:
    pickle.dump(config, f)
print(f"\n  Saved: {config_path}")

# Also save as readable JSON
import json
json_path = os.path.join(ENSEMBLE_DIR, "ensemble_config.json")
json_safe = {k: v for k, v in config.items() if k != "logo_cv_per_grna"}
json_safe["logo_cv_per_grna"] = {k: v for k, v in logo_results.items()}
with open(json_path, "w") as f:
    json.dump(json_safe, f, indent=2)
print(f"  Saved: {json_path}")

print("\n" + "=" * 55)
print("  SUMMARY")
print("=" * 55)
print(f"  LOGO-CV AUC (honest): {mean_logo:.4f}")
print(f"  Ensemble AUC (calib): {cal_auc:.4f}")
print(f"  Optimal threshold   : {best_thresh:.3f}")
print(f"  Calibration temp T  : {best_T:.2f}")
print("=" * 55 + "\n")
