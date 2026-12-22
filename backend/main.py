from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.algorithms.registry import ALGORITHM_REGISTRY
from backend.algorithms.router import router as algorithms_router
from backend.database import init_db
from backend.datasets.router import router as datasets_router
from backend.datasets.store import store
from backend.evaluation.router import router as evaluation_router
from backend.preprocessing.router import router as preprocessing_router

init_db()

app = FastAPI(
    title="ML Studio API",
    description="Interactive Machine Learning Visualizer backend engine.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets_router)
app.include_router(preprocessing_router)
app.include_router(algorithms_router)
app.include_router(evaluation_router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "engine": "ml-studio",
        "active_dataset": store.active_id,
        "algorithm_count": len(ALGORITHM_REGISTRY),
    }
