"""
Simple HTTP API for text embeddings.

This is intentionally lightweight: it loads the fastembed model once at startup,
then serves embedding vectors to other parts of the app (e.g., semantic routing).
"""

from __future__ import annotations

import json
import math
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastembed import TextEmbedding
from pydantic import BaseModel, Field

import rag_service

EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "BAAI/bge-small-en-v1.5")
EMBEDDING_API_TITLE = os.getenv("EMBEDDING_API_TITLE", "Embeddings API")

# Route config: default load read-only JSON from Node (same shape as server routeConfig).
# ROUTE_CONFIG_SOURCE=file — read ROUTE_CONFIG_PATH from disk (offline / tests).
# ROUTE_CONFIG_SOURCE=http — GET from Node (Docker-friendly).
ROUTE_CONFIG_SOURCE = os.getenv("ROUTE_CONFIG_SOURCE", "http").strip().lower()
NODE_API_BASE_URL = os.getenv("NODE_API_BASE_URL", "http://127.0.0.1:5000").rstrip("/")
ROUTE_CONFIG_URL = os.getenv(
    "ROUTE_CONFIG_URL",
    f"{NODE_API_BASE_URL}/api/internal/embedding-routes",
).strip()
EMBEDDING_SERVICE_SECRET = os.getenv("EMBEDDING_SERVICE_SECRET", "").strip()
ROUTE_CONFIG_FETCH_TTL_SEC = float(os.getenv("ROUTE_CONFIG_FETCH_TTL_SEC", "30"))
_REPO_ROOT = Path(__file__).resolve().parent.parent
ROUTE_CONFIG_PATH = os.getenv(
    "ROUTE_CONFIG_PATH",
    str(_REPO_ROOT / "server" / "src" / "embedding_routes.json"),
)


app = FastAPI(title=EMBEDDING_API_TITLE, version="1.0.0")


class EmbeddingsRequest(BaseModel):
    # Accept either `text` or `texts`.
    text: Optional[str] = None
    texts: Optional[List[str]] = None
    type: Optional[str] = "passage"   # 👈 ADD HERE

    # Optional: run a small guardrail to prevent accidental huge payloads.
    max_texts: int = Field(default=64, ge=1, le=512)

class AddRequest(BaseModel):
    texts: List[str]
    entity_id: int
    doc_id: int

class QueryRequest(BaseModel):
    query: str
    entity_id: int


class EmbeddingsResponse(BaseModel):
    model: str
    embeddings: List[List[float]]


class RouteRequest(BaseModel):
    query: str
    metadata: Optional[Dict[str, Any]] = None


class RouteResponse(BaseModel):
    route: str
    confidence: float


_model: Optional[TextEmbedding] = None
_route_state: Dict[str, Any] = {
    "mtime": None,
    "fetched_at": 0.0,
    "source": None,
    "config": None,
    "routes_index": [],
}


def _get_texts(req: EmbeddingsRequest) -> List[str]:
    if req.texts is not None:
        texts = req.texts
    elif req.text is not None:
        texts = [req.text]
    else:
        raise ValueError("Either `text` or `texts` must be provided.")

    # Basic cleanup/validation.
    texts = [t for t in texts if t is not None]
    if not texts:
        raise ValueError("No valid input text provided.")
    if len(texts) > 64:
        raise ValueError(f"Too many texts. max_texts={req.max_texts}, got {len(texts)}")
    # Ensure all inputs are strings.
    return [str(t) for t in texts]


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return -1.0
    dot = 0.0
    norm_a = 0.0
    norm_b = 0.0
    for x, y in zip(a, b):
        dot += x * y
        norm_a += x * x
        norm_b += y * y
    if norm_a == 0.0 or norm_b == 0.0:
        return -1.0
    return dot / (math.sqrt(norm_a) * math.sqrt(norm_b))


def _fetch_config_from_node(timeout=60):
    start = time.time()

    while time.time() - start < timeout:
        try:
            with httpx.Client(timeout=5.0) as client:
                r = client.get(ROUTE_CONFIG_URL)
                r.raise_for_status()
                return r.json()
        except Exception as e:
            print(f"Waiting for Node service: {e}")
            time.sleep(2)

        print("⚠️ Node not ready after timeout, continuing without config")
    return {}


def _validate_and_index_routes(config: Dict[str, Any]) -> None:
    routes = config.get("routes", [])
    if not isinstance(routes, list):
        raise ValueError("Invalid route config: routes must be an array")
    fallback = config.get("fallback_route")
    if not isinstance(fallback, str) or not fallback:
        raise ValueError("Invalid route config: fallback_route is required")
    min_conf = config.get("min_confidence", 0.45)
    if not isinstance(min_conf, (int, float)) or min_conf < 0 or min_conf > 1:
        raise ValueError("Invalid route config: min_confidence must be between 0 and 1")

    routes_index = []
    route_names = set()
    for r in routes:
        name = r.get("name")
        if not name or not isinstance(name, str):
            raise ValueError("Each route must have a string `name`")
        route_names.add(name)
        examples = r.get("examples") or []
        if not isinstance(examples, list):
            raise ValueError(f"Route {name}: examples must be an array")
        if name != fallback and len(examples) == 0:
            raise ValueError(f"Route {name}: requires at least one example")

        cleaned_examples = [str(x) for x in examples if x is not None and str(x).strip()]

        global _model
        if _model is not None:
            prefixed = ["passage: " + str(x) for x in cleaned_examples]
            embeds = [list(v) for v in _model.embed(prefixed)] if prefixed else []
        else:
            embeds = []

        routes_index.append(
            {
                "name": name,
                "examples": cleaned_examples,
                "embeddings": embeds,
            }
        )

    if fallback not in route_names:
        raise ValueError(f"fallback_route '{fallback}' not found in routes")

    _route_state["config"] = config
    _route_state["routes_index"] = routes_index


def _load_route_config_if_needed() -> Dict[str, Any]:
    global _route_state
    now = time.time()
    source = ROUTE_CONFIG_SOURCE

    if source == "file":
        path = Path(ROUTE_CONFIG_PATH)
        if not path.exists():
            raise ValueError(f"Route config file not found: {path}")
        mtime = path.stat().st_mtime
        if (
            _route_state["config"] is not None
            and _route_state.get("source") == "file"
            and _route_state.get("mtime") == mtime
        ):
            return _route_state["config"]

        with path.open("r", encoding="utf-8") as f:
            config = json.load(f)
        _validate_and_index_routes(config)
        _route_state["mtime"] = mtime
        _route_state["fetched_at"] = now
        _route_state["source"] = "file"
        return _route_state["config"]

    # HTTP: normalized JSON from Node (loadRouteConfig)
    if (
        _route_state["config"] is not None
        and _route_state.get("source") == "http"
        and (now - float(_route_state.get("fetched_at") or 0)) < ROUTE_CONFIG_FETCH_TTL_SEC
    ):
        return _route_state["config"]

    config = _fetch_config_from_node()
    if not isinstance(config, dict):
        raise ValueError("Route config from Node must be a JSON object")
    _validate_and_index_routes(config)
    _route_state["fetched_at"] = now
    _route_state["source"] = "http"
    _route_state["mtime"] = None
    return _route_state["config"]


def _choose_route(query: str) -> RouteResponse:
    global _model
    if _model is None:
        _startup()

    config = _load_route_config_if_needed()
    min_conf = float(config.get("min_confidence", 0.45))
    fallback = config.get("fallback_route")
    routes_index = _route_state["routes_index"]

    query_embedding = list(_model.embed(["query: " + query]))[0]
    query_embedding = list(query_embedding)

    best_route = fallback
    best_score = -1.0

    for route in routes_index:
        ex_embeds = route.get("embeddings", [])
        if not ex_embeds:
            continue
        route_best = max(_cosine_similarity(query_embedding, vec) for vec in ex_embeds)
        if route_best > best_score:
            best_score = route_best
            best_route = route["name"]

    if best_score < min_conf:
        return RouteResponse(route=fallback, confidence=round(float(max(best_score, 0.0)), 6))

    return RouteResponse(route=best_route, confidence=round(float(best_score), 6))


@app.on_event("startup")
def _startup() -> None:
    global _model
    # Loading the model can be expensive; do it once at startup.
    _model = TextEmbedding(EMBEDDING_MODEL_NAME)
    # Warm route config cache early (fail-fast on invalid config).
    _load_route_config_if_needed()


@app.get("/healthz")
def healthz() -> dict:
    return {"ok": True}


@app.post("/api/embeddings", response_model=EmbeddingsResponse)
def embeddings(req: EmbeddingsRequest) -> EmbeddingsResponse:
    global _model
    if _model is None:
        # Should never happen because we load at startup, but keep it safe.
        _startup()

    texts = _get_texts(req)
    
    # Prefix based on type
    if req.type == "query":
        texts = ["query: " + t for t in texts]
    else:
        texts = ["passage: " + t for t in texts]

    vectors = _model.embed(texts)
    # fastembed returns an iterable of numpy-like vectors; convert to plain lists.
    embeddings_out = [list(v) for v in vectors]

    return EmbeddingsResponse(model=EMBEDDING_MODEL_NAME, embeddings=embeddings_out)


@app.post("/api/route", response_model=RouteResponse)
def route(req: RouteRequest) -> RouteResponse:
    q = (req.query or "").strip()
    if not q:
        raise HTTPException(status_code=400, detail="query is required")
    try:
        return _choose_route(q)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/rag/add")
def add_rag(req: AddRequest):
    global _model
    if _model is None: _startup()
    
    embeddings = list(_model.embed(
        ["passage: " + t for t in req.texts]
    ))
    # Convert numpy-like iterables to flat python lists
    embeddings = [list(e) for e in embeddings]
    
    rag_service.add_documents(req.entity_id, req.doc_id, req.texts, embeddings)
    return {"status": "ok"}

@app.post("/api/rag/query")
def rag_query(req: QueryRequest):
    global _model
    if _model is None: _startup()
    
    query_embed = list(_model.embed(["query: " + req.query]))[0]
    query_embed = list(query_embed)
    
    docs = rag_service.query_rag(query_embed, req.entity_id)
    return {"chunks": docs}


@app.delete("/api/documents/{doc_id}")
def delete_document_route(doc_id: str):
    """Remove all Chroma chunks whose metadata doc_id matches (SQL documents.id)."""
    rag_service.delete_document(doc_id)
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("EMBEDDINGS_API_HOST", "0.0.0.0")
    port = int(os.getenv("EMBEDDINGS_API_PORT", "8001"))
    uvicorn.run("embedding_api:app", host=host, port=port, reload=False)

