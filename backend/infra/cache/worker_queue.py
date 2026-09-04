"""
worker_queue.py — Redis Streams Async Worker Queue (Phase 1)
============================================================
Implements the 3-lane async job queue described in Doc 11 (Section 11)
and Doc 13 (Phase 1 enterprise patterns).

Three priority lanes (Redis Streams):
  URGENT_QUEUE     — P(Malignant) ≥ 0.90  (SLA: 30s)
  STANDARD_QUEUE   — Normal diagnostic     (SLA: 2 min)
  BACKGROUND_QUEUE — Batch / training      (no SLA)

Architecture:
  Producer (langgraph-engine):
    POST /api/quantum/predict → XADD to appropriate lane → return task_id immediately

  Consumer (langgraph-worker ×4, Phase 1):
    XREADGROUP → process state machine → XACK → write result to Redis

  SSE (browser):
    GET /api/quantum/stream/{task_id} → subscribe to Redis pub/sub channel
    → receive real-time progress events

Phase 0 notes:
  In Phase 0, the queues are not consumed by workers — langgraph-engine
  processes requests inline (blocking). The queue infrastructure is built
  now so Phase 1 is a simple flip-of-a-config switch.
"""
from __future__ import annotations

import json
import logging
import os
import time
import uuid
from enum import Enum
from typing import Any, Optional

from .redis_client import get_redis_safe

logger = logging.getLogger("infra.worker_queue")

# ── Queue names ───────────────────────────────────────────────────────────────
class Queue(str, Enum):
    URGENT     = "URGENT_QUEUE"
    STANDARD   = "STANDARD_QUEUE"
    BACKGROUND = "BACKGROUND_QUEUE"

CONSUMER_GROUP = os.getenv("WORKER_GROUP", "langgraph-workers")

# ── Priority routing ──────────────────────────────────────────────────────────

def route_to_queue(p_malignant: float, job_type: str = "diagnostic") -> Queue:
    """
    Select the appropriate priority queue for a job.

    Rules (Doc 13 Section 2):
      - P(Malignant) ≥ 0.90      → URGENT   (life-critical, shortest SLA)
      - 0.50 ≤ P < 0.90          → STANDARD (normal clinical flow)
      - P < 0.50 or training job → BACKGROUND

    Parameters
    ----------
    p_malignant : Model's malignancy probability estimate ∈ [0, 1]
    job_type    : "diagnostic" | "training" | "benchmark"

    Returns
    -------
    Queue enum member.
    """
    if job_type in ("training", "benchmark"):
        return Queue.BACKGROUND
    if p_malignant >= 0.90:
        return Queue.URGENT
    if p_malignant >= 0.50:
        return Queue.STANDARD
    return Queue.BACKGROUND


# ── Producer ──────────────────────────────────────────────────────────────────

async def enqueue_job(
    queue: Queue,
    payload: dict[str, Any],
    task_id: Optional[str] = None,
) -> str:
    """
    Publish a job to a Redis Stream.

    The stream entry holds:
      task_id   — correlates the job to a QuantumDiseaseState checkpoint
      payload   — JSON-serialised job parameters (patient features, etc.)
      enqueued_at — Unix timestamp for queue-time tracking

    Returns the task_id (generated if not provided).

    In Phase 0, if Redis is unavailable, the function logs a warning and
    returns the task_id without publishing — the caller falls back to
    inline processing.
    """
    if task_id is None:
        task_id = str(uuid.uuid4())

    entry = {
        "task_id":     task_id,
        "payload":     json.dumps(payload),
        "enqueued_at": str(time.time()),
    }

    redis = await get_redis_safe()
    if redis:
        try:
            msg_id = await redis.xadd(queue.value, entry)
            logger.info(
                "Enqueued job task_id=%s queue=%s msg_id=%s",
                task_id, queue.value, msg_id,
            )
        except Exception as e:
            logger.warning("Queue XADD failed (%s) — falling back to inline: %s", queue.value, e)
    else:
        logger.warning(
            "Redis unavailable — job task_id=%s will be processed inline.", task_id
        )

    return task_id


# ── SSE progress publisher ────────────────────────────────────────────────────

async def publish_progress(
    task_id: str,
    node: str,
    status: str,
    data: Optional[dict[str, Any]] = None,
) -> None:
    """
    Publish a real-time progress event to the Redis pub/sub channel
    that the SSE endpoint subscribes to.

    Channel: sse:{task_id}
    Message: JSON with node, status, timestamp, and optional data payload.

    Used by each LangGraph node to push incremental progress to the
    browser (e.g. "Node 2 complete — routing to quantum execution").
    """
    redis = await get_redis_safe()
    if not redis:
        return
    channel = f"sse:{task_id}"
    event = json.dumps({
        "task_id":   task_id,
        "node":      node,
        "status":    status,
        "timestamp": time.time(),
        "data":      data or {},
    })
    try:
        await redis.publish(channel, event)
        logger.debug("SSE published: channel=%s node=%s status=%s", channel, node, status)
    except Exception as e:
        logger.warning("SSE publish failed: %s", e)


# ── Consumer (Phase 1 langgraph-worker) ───────────────────────────────────────

async def ensure_consumer_groups_exist() -> None:
    """
    Create Redis Stream consumer groups if they don't already exist.
    Must be called once at worker startup.

    If the stream doesn't exist yet, uses MKSTREAM flag to create it.
    """
    redis = await get_redis_safe()
    if not redis:
        return
    for queue in Queue:
        try:
            await redis.xgroup_create(
                name=queue.value,
                groupname=CONSUMER_GROUP,
                id="$",          # only consume new messages
                mkstream=True,   # create stream if not exists
            )
            logger.info("Consumer group created: queue=%s group=%s", queue.value, CONSUMER_GROUP)
        except Exception as e:
            # BUSYGROUP means the group already exists — that's fine
            if "BUSYGROUP" in str(e):
                logger.debug("Consumer group already exists: %s", queue.value)
            else:
                logger.warning("Failed to create consumer group for %s: %s", queue.value, e)


async def consume_next_job(
    consumer_id: str,
    queues: list[Queue] = None,
    block_ms: int = 2000,
) -> Optional[tuple[Queue, str, dict[str, Any]]]:
    """
    Read the next job from the queue(s) using XREADGROUP.

    Checks queues in priority order (URGENT → STANDARD → BACKGROUND).
    Blocks for `block_ms` milliseconds if no job is immediately available.

    Parameters
    ----------
    consumer_id : Unique worker identifier (e.g. "worker-0", "worker-3").
    queues      : Queue list to poll (default: all three in priority order).
    block_ms    : Max ms to block if no messages available.

    Returns
    -------
    (queue, message_id, job_payload) or None if no job available.
    """
    if queues is None:
        queues = [Queue.URGENT, Queue.STANDARD, Queue.BACKGROUND]

    redis = await get_redis_safe()
    if not redis:
        return None

    for queue in queues:
        try:
            msgs = await redis.xreadgroup(
                groupname=CONSUMER_GROUP,
                consumername=consumer_id,
                streams={queue.value: ">"},
                count=1,
                block=block_ms,
            )
            if msgs:
                stream_name, entries = msgs[0]
                msg_id, fields = entries[0]
                payload = json.loads(fields.get("payload", "{}"))
                payload["task_id"] = fields.get("task_id", payload.get("task_id"))
                return queue, msg_id, payload
        except Exception as e:
            logger.warning("XREADGROUP failed for %s: %s", queue.value, e)

    return None


async def acknowledge_job(queue: Queue, message_id: str) -> None:
    """XACK the processed job — removes it from the PEL (pending entries list)."""
    redis = await get_redis_safe()
    if redis:
        try:
            await redis.xack(queue.value, CONSUMER_GROUP, message_id)
        except Exception as e:
            logger.warning("XACK failed for %s: %s", message_id, e)
