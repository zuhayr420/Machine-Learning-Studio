from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from backend.database import delete_experiment, list_experiments
from backend.datasets.store import store
from .engine import evaluate_algorithm, run_algorithm_race

router = APIRouter(prefix="/api", tags=["evaluation"])


class EvaluateRequest(BaseModel):
    dataset_id: Optional[str] = None
    algorithm_id: str
    params: Dict[str, Any] = {}
    test_size: float = 0.2
    random_state: int = 42


class RaceRequest(BaseModel):
    dataset_id: Optional[str] = None
    algorithm_ids: List[str]
    test_size: float = 0.2
    random_state: int = 42


@router.post("/evaluate")
def evaluate(payload: EvaluateRequest):
    try:
        entry = store.get(payload.dataset_id) if payload.dataset_id else store.get_active()
        return evaluate_algorithm(
            entry=entry,
            algo_id=payload.algorithm_id,
            params=payload.params,
            test_size=payload.test_size,
            random_state=payload.random_state,
            log_to_db=True,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/race")
def race(payload: RaceRequest):
    try:
        entry = store.get(payload.dataset_id) if payload.dataset_id else store.get_active()
        return run_algorithm_race(
            entry=entry,
            algo_ids=payload.algorithm_ids,
            test_size=payload.test_size,
            random_state=payload.random_state,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/experiments")
def get_experiments(limit: int = Query(25, ge=1, le=100)):
    return {"experiments": list_experiments(limit=limit)}


@router.delete("/experiments/{exp_id}")
def remove_experiment(exp_id: int):
    deleted = delete_experiment(exp_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    return {"deleted": True, "id": exp_id}
