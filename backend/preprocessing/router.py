from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.datasets.store import store
from .engine import apply_preprocessing

router = APIRouter(prefix="/api/preprocessing", tags=["preprocessing"])


class PreprocessingRequest(BaseModel):
    dataset_id: Optional[str] = None
    target_column: Optional[str] = None
    feature_columns: Optional[List[str]] = None
    remove_duplicates: bool = False
    missing_strategy: str = "none"  # none | drop | mean | median | mode
    outlier_method: str = "none"  # none | iqr | zscore
    outlier_threshold: float = 1.5
    remove_outliers: bool = True
    encoding: str = "none"  # none | label | onehot
    scaler: str = "none"  # none | standard | minmax
    test_size: float = 0.2
    random_state: int = 42
    commit_as_active: bool = False


@router.post("/apply")
def run_preprocessing(payload: PreprocessingRequest):
    try:
        entry = store.get(payload.dataset_id) if payload.dataset_id else store.get_active()
        return apply_preprocessing(
            entry=entry,
            config=payload.model_dump(),
            commit_as_active=payload.commit_as_active,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
