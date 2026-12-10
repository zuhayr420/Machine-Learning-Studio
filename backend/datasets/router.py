from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel

from .profiler import compute_distribution, profile_dataset
from .store import store

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


class SyntheticRequest(BaseModel):
    kind: str  # moons | circles | blobs | linear_synthetic
    n_samples: int = 300
    noise: float = 0.15
    centers: int = 3
    random_state: int = 42


@router.get("")
def list_datasets():
    return {
        "active_id": store.active_id,
        "datasets": store.list_catalog(),
    }


@router.get("/active")
def get_active_dataset(preview_rows: int = Query(20, ge=1, le=100)):
    entry = store.get_active()
    return profile_dataset(entry, preview_rows=preview_rows)


@router.get("/{dataset_id}")
def get_dataset_profile(dataset_id: str, preview_rows: int = Query(20, ge=1, le=100)):
    try:
        entry = store.get(dataset_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return profile_dataset(entry, preview_rows=preview_rows)


@router.post("/{dataset_id}/activate")
def activate_dataset(dataset_id: str):
    try:
        entry = store.set_active(dataset_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return profile_dataset(entry, preview_rows=20)


@router.get("/{dataset_id}/distribution")
def get_column_distribution(
    dataset_id: str,
    column: str = Query(..., min_length=1),
    bins: int = Query(20, ge=5, le=60),
):
    try:
        entry = store.get(dataset_id)
        return compute_distribution(entry, column=column, bins=bins)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/synthetic")
def create_synthetic(payload: SyntheticRequest):
    try:
        entry = store.register_synthetic(
            kind=payload.kind,
            n_samples=payload.n_samples,
            noise=payload.noise,
            centers=payload.centers,
            random_state=payload.random_state,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return profile_dataset(entry, preview_rows=20)


@router.post("/upload")
async def upload_csv(
    file: UploadFile = File(...),
    target_column: Optional[str] = Form(None),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported.")
    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="CSV file exceeds 25MB limit.")
    try:
        entry = store.register_upload(file.filename, content, target_column=target_column)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return profile_dataset(entry, preview_rows=20)
