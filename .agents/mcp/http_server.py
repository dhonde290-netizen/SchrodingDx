"""
http_server.py — HTTP Transport Wrapper for bioinformatics-mcp
==============================================================
The original bioinformatics_mcp_server.py uses stdio transport (for
Antigravity IDE local use). Inside Docker, other containers need to call
it over HTTP on port :8004.

This module wraps the same _dispatch() function behind a FastAPI API,
exposing:
  GET  /health          → liveness probe (Docker HEALTHCHECK)
  GET  /tools           → list all 14 available tools + schemas
  POST /tools/call      → invoke a tool by name with arguments

The stdio MCP server continues to work unchanged (for local IDE use).
The HTTP server is what docker-compose uses.
"""
from __future__ import annotations

import importlib
import logging
import os
import sys
import time
from typing import Any

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# ── Import the tool dispatcher from the original server module ─────────────────
# The original server lives in the same directory.
# We import its private _dispatch() and TOOLS list — no code duplication.
sys.path.insert(0, os.path.dirname(__file__))
import bioinformatics_mcp_server as _mcp  # noqa: E402

logging.basicConfig(
    level=getattr(logging, os.getenv("LOG_LEVEL", "INFO").upper(), logging.INFO),
    format="%(asctime)s | %(name)s | %(levelname)s | %(message)s",
)
logger = logging.getLogger("bioinformatics_mcp.http")

_START_TIME = time.time()

# ── FastAPI app ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Bioinformatics MCP Server",
    description=(
        "HTTP transport wrapper for the SchrodingDx bioinformatics + quantum ML "
        "MCP toolbox. Exposes 14 tools (Section A: CRISPR/gene-editing; "
        "Section B: Hybrid QML) over a REST API for inter-container communication "
        "on the crispr-net Docker network.\n\n"
        "Internal-only: never exposed to the host machine."
    ),
    version="2.0.0",
)

# Internal-only — only containers on crispr-net should call this
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://langgraph-engine:8000",
        "http://crispr-engine:8002",
        "http://quantum-gateway:8001",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ── Request / Response schemas ─────────────────────────────────────────────────

class ToolCallRequest(BaseModel):
    """
    Body for POST /tools/call

    Fields
    ------
    name       : Tool name (one of the 14 registered tools).
    arguments  : Key-value arguments passed to the tool.  Must match the
                 tool's inputSchema defined in bioinformatics_mcp_server.py.
    """
    name: str
    arguments: dict[str, Any] = {}


class ToolCallResponse(BaseModel):
    tool:    str
    result:  Any
    ok:      bool
    error:   str | None = None
    latency_ms: float


# ── Middleware: request timing ─────────────────────────────────────────────────

@app.middleware("http")
async def add_timing(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Response-Time-Ms"] = f"{(time.perf_counter()-t0)*1000:.1f}"
    return response


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"])
async def health() -> JSONResponse:
    """
    Liveness probe — used by Docker HEALTHCHECK and compose depends_on conditions.
    Always returns 200 as long as the process is alive and the MCP module loaded.
    """
    return JSONResponse({
        "status":    "ok",
        "uptime_s":  round(time.time() - _START_TIME, 1),
        "tools":     len(_mcp.TOOLS),
        "bio_available":      _mcp.BIO_AVAILABLE,
        "pennylane_available": _mcp.PL_AVAILABLE,
        "sklearn_available":  _mcp.SK_AVAILABLE,
        "xgboost_available":  _mcp.XGB_AVAILABLE,
    })


@app.get("/tools", tags=["Tools"])
async def list_tools() -> JSONResponse:
    """
    Return the full list of available tools with their inputSchema.
    Matches the MCP tools/list protocol response format.
    """
    tools_out = []
    for t in _mcp.TOOLS:
        tools_out.append({
            "name":        t.name,
            "description": t.description,
            "inputSchema": t.inputSchema,
        })
    return JSONResponse({"tools": tools_out, "count": len(tools_out)})


@app.post("/tools/call", response_model=ToolCallResponse, tags=["Tools"])
async def call_tool(req: ToolCallRequest) -> ToolCallResponse:
    """
    Invoke a tool by name with the provided arguments.

    Internally calls the same `_dispatch()` function used by the stdio MCP
    server — no code duplication between local and container mode.

    Returns the tool result as structured JSON.  On error, `ok=False` and
    `error` contains the exception message (tool not found, validation error,
    NCBI timeout, etc.).
    """
    # Validate tool name
    known = {t.name for t in _mcp.TOOLS}
    if req.name not in known:
        raise HTTPException(
            status_code=404,
            detail=f"Tool '{req.name}' not found. Available: {sorted(known)}",
        )

    t0 = time.perf_counter()
    try:
        result = _mcp._dispatch(req.name, req.arguments)
        latency_ms = (time.perf_counter() - t0) * 1000
        logger.info("tool=%s ok=True latency=%.1fms", req.name, latency_ms)
        return ToolCallResponse(
            tool=req.name,
            result=result,
            ok=True,
            error=None,
            latency_ms=round(latency_ms, 2),
        )
    except Exception as exc:
        latency_ms = (time.perf_counter() - t0) * 1000
        logger.error("tool=%s error=%s", req.name, exc)
        return ToolCallResponse(
            tool=req.name,
            result=None,
            ok=False,
            error=str(exc),
            latency_ms=round(latency_ms, 2),
        )


# ── Entrypoint ─────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    port = int(os.getenv("MCP_PORT", "8004"))
    uvicorn.run(
        "http_server:app",
        host="0.0.0.0",
        port=port,
        log_level=os.getenv("LOG_LEVEL", "info").lower(),
        loop="asyncio",
    )
