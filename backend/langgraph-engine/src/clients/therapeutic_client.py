"""
therapeutic_client.py — Async client for the crispr-engine (Tx) service.

The crispr-engine lives at THERAPEUTIC_SERVICE_URL (default http://localhost:8002,
http://crispr-engine:8002 inside crispr-net) and exposes:
  GET  /api/therapeutic/health
  POST /api/therapeutic/design
  GET  /api/therapeutic/status/{task_id}
  GET  /api/therapeutic/candidates/{task_id}
  GET  /api/therapeutic/metrics

All functions here degrade gracefully: the Dx pipeline must keep running when the
Tx service is unavailable (Node 7 sets therapeutic_status="service_unavailable").
Never raise out of this module.
"""
from __future__ import annotations

import logging
import os
from typing import Any, Dict, Optional

logger = logging.getLogger("crispr.clients.therapeutic")

try:
    import httpx
    _HTTPX_AVAILABLE = True
except ImportError:  # pragma: no cover
    _HTTPX_AVAILABLE = False
    logger.warning("httpx not installed — therapeutic client disabled.")

THERAPEUTIC_SERVICE_URL: str = os.getenv(
    "THERAPEUTIC_SERVICE_URL", "http://localhost:8002"
)
HEALTH_TIMEOUT_S: float = float(os.getenv("THERAPEUTIC_HEALTH_TIMEOUT_S", "3.0"))
READ_TIMEOUT_S: float = float(os.getenv("THERAPEUTIC_READ_TIMEOUT_S", "10.0"))


def _unavailable(reason: str) -> Dict[str, Any]:
    return {
        "status": "unavailable",
        "service": "crispr-engine",
        "url": THERAPEUTIC_SERVICE_URL,
        "reason": reason,
    }


async def check_therapeutic_health() -> Dict[str, Any]:
    """
    Liveness probe for the crispr-engine.
    Returns the upstream JSON body on success, e.g.
      {"status": "ok", "service": "crispr-engine", "version": "1.0.0"}
    On any failure returns {"status": "unavailable", ...} — never raises.
    """
    if not _HTTPX_AVAILABLE:
        return _unavailable("httpx_not_installed")

    url = f"{THERAPEUTIC_SERVICE_URL}/api/therapeutic/health"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(HEALTH_TIMEOUT_S)) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            body = resp.json()
            body.setdefault("url", THERAPEUTIC_SERVICE_URL)
            return body
    except httpx.TimeoutException:
        logger.warning("therapeutic health timed out after %ss (%s)", HEALTH_TIMEOUT_S, url)
        return _unavailable("timeout")
    except httpx.HTTPStatusError as e:
        logger.warning("therapeutic health returned %s (%s)", e.response.status_code, url)
        return _unavailable(f"http_{e.response.status_code}")
    except httpx.RequestError as e:
        logger.warning("therapeutic engine unreachable — %s (%s)", e, url)
        return _unavailable("unreachable")
    except Exception as e:  # defensive: malformed JSON, etc.
        logger.warning("therapeutic health unexpected error — %s", e)
        return _unavailable("unexpected_error")


async def get_therapeutic_candidates(task_id: str) -> Optional[Dict[str, Any]]:
    """
    Fetch the cached Tx result for a completed pipeline run.
    Returns the parsed body, or None if unavailable / not found.
    """
    if not _HTTPX_AVAILABLE:
        return None

    url = f"{THERAPEUTIC_SERVICE_URL}/api/therapeutic/candidates/{task_id}"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(READ_TIMEOUT_S)) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            return resp.json()
    except Exception as e:
        logger.warning("[%s] therapeutic candidates fetch failed — %s", task_id, e)
        return None
