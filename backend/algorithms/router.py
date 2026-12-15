from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from backend.datasets.store import store
from .executor import execute_algorithm
from .registry import ALGORITHM_REGISTRY, CATEGORY_LABELS, list_algorithms

router = APIRouter(prefix="/api/algorithms", tags=["algorithms"])


class RunAlgorithmRequest(BaseModel):
    dataset_id: Optional[str] = None
    params: Dict[str, Any] = {}
    test_size: float = 0.2
    random_state: int = 42


@router.get("")
def get_algorithms(category: Optional[str] = Query(None)):
    items = list_algorithms(category)
    return {
        "total": len(ALGORITHM_REGISTRY),
        "categories": CATEGORY_LABELS,
        "algorithms": items,
    }


@router.get("/{algo_id}")
def get_algorithm_detail(algo_id: str):
    if algo_id not in ALGORITHM_REGISTRY:
        raise HTTPException(status_code=404, detail=f"Algorithm '{algo_id}' not found.")
    return ALGORITHM_REGISTRY[algo_id]


@router.post("/{algo_id}/run")
def run_algorithm(algo_id: str, payload: RunAlgorithmRequest):
    try:
        entry = store.get(payload.dataset_id) if payload.dataset_id else store.get_active()
        return execute_algorithm(
            entry=entry,
            algo_id=algo_id,
            params=payload.params,
            test_size=payload.test_size,
            random_state=payload.random_state,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
