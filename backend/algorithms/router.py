from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from backend.datasets.store import store
from .deep_rl_traces import trace_gridworld_rl, trace_pytorch_mlp
from .executor import execute_algorithm
from .playground_traces import (
    trace_decision_tree,
    trace_kmeans,
    trace_linear_classifier,
    trace_linear_regression_gd,
)
from .registry import ALGORITHM_REGISTRY, CATEGORY_LABELS, list_algorithms

router = APIRouter(prefix="/api/algorithms", tags=["algorithms"])


class RunAlgorithmRequest(BaseModel):
    dataset_id: Optional[str] = None
    params: Dict[str, Any] = {}
    test_size: float = 0.2
    random_state: int = 42


class PlaygroundTraceRequest(BaseModel):
    params: Dict[str, Any] = {}


@router.get("")
def get_algorithms(category: Optional[str] = Query(None)):
    items = list_algorithms(category)
    return {
        "total": len(ALGORITHM_REGISTRY),
        "categories": CATEGORY_LABELS,
        "algorithms": items,
    }


@router.post("/playground/{trace_id}")
def get_playground_trace(trace_id: str, payload: PlaygroundTraceRequest):
    p = payload.params or {}
    try:
        if trace_id == "linear_regression":
            return trace_linear_regression_gd(
                n_samples=int(p.get("n_samples", 60)),
                learning_rate=float(p.get("learning_rate", 0.05)),
                epochs=int(p.get("epochs", 45)),
                noise=float(p.get("noise", 1.2)),
                seed=int(p.get("seed", 42)),
            )
        if trace_id == "kmeans":
            return trace_kmeans(
                n_samples=int(p.get("n_samples", 120)),
                k=int(p.get("k", 3)),
                max_iters=int(p.get("max_iters", 15)),
                seed=int(p.get("seed", 42)),
            )
        if trace_id in {"logistic_regression", "perceptron"}:
            return trace_linear_classifier(
                mode=trace_id,
                n_samples=int(p.get("n_samples", 90)),
                learning_rate=float(p.get("learning_rate", 0.25)),
                epochs=int(p.get("epochs", 40)),
                seed=int(p.get("seed", 42)),
            )
        if trace_id == "decision_tree":
            return trace_decision_tree(
                criterion=str(p.get("criterion", "gini")),
                max_depth=int(p.get("max_depth", 3)),
                n_samples=int(p.get("n_samples", 90)),
                seed=int(p.get("seed", 42)),
            )
        if trace_id == "mlp":
            hidden = p.get("hidden_layers", [6, 4])
            if isinstance(hidden, str):
                hidden = [int(x.strip()) for x in hidden.split(",") if x.strip().isdigit()]
            return trace_pytorch_mlp(
                dataset=str(p.get("dataset", "moons")),
                hidden_layers=hidden,
                activation=str(p.get("activation", "tanh")),
                learning_rate=float(p.get("learning_rate", 0.08)),
                epochs=int(p.get("epochs", 45)),
                seed=int(p.get("seed", 42)),
            )
        if trace_id in {"q_learning", "sarsa"}:
            return trace_gridworld_rl(
                algorithm=trace_id,
                alpha=float(p.get("alpha", 0.25)),
                gamma=float(p.get("gamma", 0.9)),
                epsilon=float(p.get("epsilon", 0.25)),
                episodes=int(p.get("episodes", 35)),
                seed=int(p.get("seed", 42)),
            )
        raise HTTPException(status_code=404, detail=f"Playground trace '{trace_id}' not found.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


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
