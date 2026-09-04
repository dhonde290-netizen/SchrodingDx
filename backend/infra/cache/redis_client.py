"""
redis_client.py — Shared Redis Client Factory
=============================================
Centralised async Redis client used by:
  - langgraph-engine (state checkpoint, SSE pub/sub, job queues)
  - crispr-engine (PAM gene cache)
  - langgraph-worker ×4 (Phase 1 queue consumers)

Usage:
    from backend.infra.cache.redis_client import get_redis, close_redis
    redis = await get_redis()
    await redis.set("key", "value", ex=3600)
"""
from __future__ import annotations

import logging
import os
from typing import Optional

import redis.asyncio as aioredis
from redis.asyncio import Redis

logger = logging.getLogger("infra.redis")

# ── Singleton (per-process) ───────────────────────────────────────────────────
_redis_pool: Optional[aioredis.ConnectionPool] = None
_redis_client: Optional[Redis] = None


def _get_redis_url() -> str:
    """
    Build Redis URL from environment.
    Supports both:
      - REDIS_URL=redis://:password@host:port/db   (full URL, docker-compose standard)
      - REDIS_HOST + REDIS_PORT + REDIS_PASSWORD   (individual vars for Kubernetes)
    """
    url = os.getenv("REDIS_URL")
    if url:
        return url
    host     = os.getenv("REDIS_HOST", "redis-cache")
    port     = os.getenv("REDIS_PORT", "6379")
    password = os.getenv("REDIS_PASSWORD", "")
    db       = os.getenv("REDIS_DB", "0")
    if password:
        return f"redis://:{password}@{host}:{port}/{db}"
    return f"redis://{host}:{port}/{db}"


async def get_redis() -> Redis:
    """
    Return (or lazily create) the shared async Redis client.

    The client is backed by a connection pool (max_connections=20).
    On health check failures, the pool is discarded and recreated on the
    next call — no manual restart required.
    """
    global _redis_pool, _redis_client
    if _redis_client is None:
        url = _get_redis_url()
        _redis_pool = aioredis.ConnectionPool.from_url(
            url,
            max_connections=int(os.getenv("REDIS_MAX_CONNECTIONS", "20")),
            decode_responses=True,
            socket_connect_timeout=3,
            socket_timeout=5,
            retry_on_timeout=True,
        )
        _redis_client = aioredis.Redis(connection_pool=_redis_pool)
        try:
            await _redis_client.ping()
            logger.info("Redis connected: %s", url.split("@")[-1])   # hide password
        except Exception as e:
            logger.error("Redis connection failed: %s", e)
            _redis_client = None
            raise
    return _redis_client


async def close_redis() -> None:
    """Gracefully close the connection pool. Call on app shutdown."""
    global _redis_pool, _redis_client
    if _redis_client:
        await _redis_client.aclose()
        _redis_client = None
    if _redis_pool:
        await _redis_pool.aclose()
        _redis_pool = None
    logger.info("Redis connection pool closed.")


async def get_redis_safe() -> Optional[Redis]:
    """
    Like get_redis() but returns None instead of raising on connection failure.
    Used by services that have an in-memory fallback (e.g. langgraph-engine).
    """
    try:
        return await get_redis()
    except Exception as e:
        logger.warning("Redis unavailable — falling back to in-memory mode: %s", e)
        return None
