"""
pam_cache.py — Redis-Backed PAM Gene Cache
==========================================
Implements the PAM gene cache described in Doc 11 (Section 11) and Doc 13.

Problem solved:
  KRAS is queried by 10 patients in the same hour.
  Without caching, PAM scanning runs 10 times:
    10 × (NCBI FASTA fetch ~300ms + PAM scan ~150ms) = 10 × 450ms = 4.5s wasted
  With the cache, it runs once then O(1) for the remaining 9 patients.

Cache design:
  Key pattern:   pam:{gene_symbol}:{pam_type}
  Example:       pam:KRAS:NGG
  Value:         JSON-serialised list of PAMSite objects
  TTL:           86400 seconds (24 hours) — gene sequences change rarely
  DB:            Redis DB 1 (separate from state DB 0 and queue DB 2)

Scanning strategy (G-1 fix: both strands):
  + strand: find NGG motifs in sequence left-to-right
  - strand: reverse-complement, find NGG motifs (= CCN on + strand)

PAM fallback cascade (G-6 fix):
  Priority: NGG → NAG → NG → SpRY  (any N)
  The cascade ensures we always find at least one candidate even on
  gene sequences with no canonical NGG sites.
"""
from __future__ import annotations

import json
import logging
import os
import re
from dataclasses import asdict, dataclass
from typing import Any, Optional

from .redis_client import get_redis_safe

logger = logging.getLogger("infra.pam_cache")

# ── Config ─────────────────────────────────────────────────────────────────────
PAM_CACHE_TTL: int = int(os.getenv("PAM_CACHE_TTL", "86400"))   # 24h
PAM_CACHE_DB:  int = int(os.getenv("PAM_CACHE_DB", "1"))
SPACER_LEN:    int = 20  # canonical SpCas9 spacer length


# ── Data Model ─────────────────────────────────────────────────────────────────

@dataclass
class PAMSite:
    """
    A single PAM site candidate on a gene sequence.

    Fields
    ------
    position   : 0-indexed start of the PAM motif on the queried strand
    strand     : "+" (forward) or "-" (reverse complement)
    pam        : Exact PAM sequence found (e.g. "AGG", "NAG")
    spacer     : 20 nt protospacer immediately upstream of the PAM
    pam_type   : The PAM family matched (NGG, NAG, NG, SpRY)
    gc_content : GC fraction of the spacer ∈ [0, 1]
    """
    position:    int
    strand:      str
    pam:         str
    spacer:      str
    pam_type:    str
    gc_content:  float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> "PAMSite":
        return cls(**d)


# ── PAM Patterns (G-6: fallback cascade) ──────────────────────────────────────

# Order matters — NGG is checked first (highest specificity).
# Each entry: (pam_type_label, regex_pattern_on_the_scanned_strand)
PAM_CASCADE: list[tuple[str, str]] = [
    ("NGG",  r"[ACGT]GG"),    # SpCas9 canonical
    ("NAG",  r"[ACGT]AG"),    # SpCas9 near-PAM (reduced efficiency)
    ("NG",   r"[ACGT]G"),     # SaCas9 / xCas9 expanded
    ("SpRY", r"[ACGT]{3}"),   # SpRY — PAMless (any trinucleotide)
]


def _reverse_complement(seq: str) -> str:
    """Return the reverse complement of a DNA sequence (ACGT only)."""
    complement = str.maketrans("ACGTacgt", "TGCAtgca")
    return seq.translate(complement)[::-1]


def _gc(spacer: str) -> float:
    """GC fraction of a DNA string."""
    if not spacer:
        return 0.0
    gc = sum(1 for b in spacer.upper() if b in "GC")
    return round(gc / len(spacer), 4)


def _scan_strand(sequence: str, strand: str, pam_type: str, pattern: str) -> list[PAMSite]:
    """
    Scan `sequence` for all matches of `pattern` (PAM regex).
    For each match, extract the upstream 20 nt spacer.

    Parameters
    ----------
    sequence  : DNA string to scan (already on the correct strand).
    strand    : "+" or "-" (recorded in PAMSite metadata).
    pam_type  : label ("NGG", "NAG", etc.)
    pattern   : compiled-safe regex string.

    Returns
    -------
    List of PAMSite objects.
    """
    sites: list[PAMSite] = []
    for m in re.finditer(pattern, sequence, re.IGNORECASE):
        pam_start = m.start()
        spacer_start = pam_start - SPACER_LEN
        if spacer_start < 0:
            continue  # Not enough upstream sequence
        spacer = sequence[spacer_start:pam_start]
        pam_seq = m.group(0).upper()
        sites.append(PAMSite(
            position=pam_start,
            strand=strand,
            pam=pam_seq,
            spacer=spacer.upper(),
            pam_type=pam_type,
            gc_content=_gc(spacer),
        ))
    return sites


# ── Async PAM scan (G-1 fix: both strands + G-6 fix: cascade) ─────────────────

async def _find_pam_sites_both_strands(
    gene_symbol: str,
    pam_type: str,
    ncbi_fetcher,          # callable: async (gene_symbol: str) -> str
) -> list[dict[str, Any]]:
    """
    Fetch the gene FASTA via `ncbi_fetcher` then scan BOTH strands.

    - Forward (+) strand: scan the raw sequence
    - Reverse (-) strand: scan the reverse complement

    If `pam_type` is one of the cascade members, only that type is scanned.
    If `pam_type` is "CASCADE", the full NGG→NAG→NG→SpRY cascade runs and
    the first type that yields ≥ 1 site is returned (G-6 logic).

    Returns
    -------
    List of PAMSite.to_dict() objects (JSON-serialisable).
    """
    sequence: str = await ncbi_fetcher(gene_symbol)
    sequence = "".join(c for c in sequence if c.upper() in "ACGTN")
    rc_sequence = _reverse_complement(sequence)

    if pam_type == "CASCADE":
        # G-6: try each PAM type in priority order; return first non-empty result
        for (pt_label, pt_pattern) in PAM_CASCADE:
            fwd = _scan_strand(sequence, "+", pt_label, pt_pattern)
            rev = _scan_strand(rc_sequence, "-", pt_label, pt_pattern)
            sites = fwd + rev
            if sites:
                logger.info(
                    "PAM cascade: %s|%s → %d sites (type=%s)",
                    gene_symbol, pam_type, len(sites), pt_label,
                )
                return [s.to_dict() for s in sites]
        logger.warning("PAM cascade found NO sites for gene=%s", gene_symbol)
        return []
    else:
        # Direct single-type scan
        pattern = dict(PAM_CASCADE).get(pam_type, r"[ACGT]GG")
        fwd = _scan_strand(sequence, "+", pam_type, pattern)
        rev = _scan_strand(rc_sequence, "-", pam_type, pattern)
        return [s.to_dict() for s in fwd + rev]


# ── Public cache interface ─────────────────────────────────────────────────────

async def get_pam_sites_cached(
    gene_symbol: str,
    pam_type: str,
    ncbi_fetcher,
) -> list[PAMSite]:
    """
    Cache-aware PAM site lookup.

    Algorithm:
    1. Build Redis key: pam:{gene_symbol}:{pam_type}
    2. HIT  → deserialise and return immediately  (O(1))
    3. MISS → call _find_pam_sites_both_strands()
            → serialise to JSON → store with 24h TTL
            → return result
    4. Redis down → skip cache, run scan directly (graceful degradation)

    Parameters
    ----------
    gene_symbol  : HGNC gene symbol, e.g. "KRAS", "BRCA1"
    pam_type     : "NGG" | "NAG" | "NG" | "SpRY" | "CASCADE"
    ncbi_fetcher : async callable (gene_symbol) -> raw FASTA sequence string

    Returns
    -------
    List of PAMSite objects.
    """
    redis = await get_redis_safe()
    cache_key = f"pam:{gene_symbol.upper()}:{pam_type}"

    # ── Cache HIT ──────────────────────────────────────────────────────────────
    if redis:
        try:
            cached = await redis.get(cache_key)
            if cached:
                raw = json.loads(cached)
                logger.debug("PAM cache HIT: %s → %d sites", cache_key, len(raw))
                return [PAMSite.from_dict(d) for d in raw]
        except Exception as e:
            logger.warning("PAM cache GET failed: %s", e)

    # ── Cache MISS — scan ──────────────────────────────────────────────────────
    logger.info("PAM cache MISS: %s — scanning both strands", cache_key)
    raw_sites = await _find_pam_sites_both_strands(gene_symbol, pam_type, ncbi_fetcher)

    # ── Store result ───────────────────────────────────────────────────────────
    if redis and raw_sites:
        try:
            await redis.setex(cache_key, PAM_CACHE_TTL, json.dumps(raw_sites))
            logger.debug("PAM cache SET: %s (TTL=%ds)", cache_key, PAM_CACHE_TTL)
        except Exception as e:
            logger.warning("PAM cache SET failed: %s", e)

    return [PAMSite.from_dict(d) for d in raw_sites]


async def invalidate_pam_cache(gene_symbol: str, pam_type: Optional[str] = None) -> int:
    """
    Manually invalidate a cached gene's PAM sites.
    Used when a gene sequence update is detected (e.g., RefSeq version bump).

    Parameters
    ----------
    gene_symbol : Gene to invalidate.
    pam_type    : Specific PAM type key to invalidate, or None to invalidate all types.

    Returns
    -------
    Number of keys deleted.
    """
    redis = await get_redis_safe()
    if not redis:
        return 0
    if pam_type:
        deleted = await redis.delete(f"pam:{gene_symbol.upper()}:{pam_type}")
    else:
        # Delete all PAM type variants for this gene
        pattern = f"pam:{gene_symbol.upper()}:*"
        keys = await redis.keys(pattern)
        deleted = await redis.delete(*keys) if keys else 0
    logger.info("PAM cache invalidated %d key(s) for gene=%s", deleted, gene_symbol)
    return deleted
