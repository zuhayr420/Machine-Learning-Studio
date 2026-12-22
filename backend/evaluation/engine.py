from __future__ import annotations

import math
import time
from typing import Any, Dict, List, Optional

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    calinski_harabasz_score,
    confusion_matrix,
    davies_bouldin_score,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
    roc_curve,
    silhouette_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, label_binarize

from backend.algorithms.executor import build_estimator, prepare_numeric_xy
from backend.algorithms.registry import ALGORITHM_REGISTRY
from backend.database import log_experiment
from backend.datasets.store import DatasetEntry


def _r(v: Any, nd: int = 4) -> Optional[float]:
    if v is None:
        return None
    try:
        f = float(v)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, nd)
    except Exception:
        return None


def _compute_decision_boundary_2d(
    algo_id: str,
    params: Dict[str, Any],
    X: np.ndarray,
    y: np.ndarray,
) -> Optional[Dict[str, Any]]:
    if X.shape[1] < 2:
        return None
    X2 = X[:, :2]
    try:
        est = build_estimator(algo_id, params)
        est.fit(X2, y)
        g = 22
        gx = np.linspace(float(X2[:, 0].min() - 0.5), float(X2[:, 0].max() + 0.5), g)
        gy = np.linspace(float(X2[:, 1].min() - 0.5), float(X2[:, 1].max() + 0.5), g)
        xx, yy = np.meshgrid(gx, gy)
        zz = est.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(g, g)
        return {
            "grid_x": [_r(v, 3) for v in gx],
            "grid_y": [_r(v, 3) for v in gy],
            "z": [[int(c) for c in row] for row in zz.tolist()],
            "x": [_r(v, 3) for v in X2[:, 0]],
            "y": [_r(v, 3) for v in X2[:, 1]],
            "labels": [int(c) for c in y],
        }
    except Exception:
        return None


def evaluate_algorithm(
    entry: DatasetEntry,
    algo_id: str,
    params: Optional[Dict[str, Any]] = None,
    test_size: float = 0.2,
    random_state: int = 42,
    log_to_db: bool = True,
) -> Dict[str, Any]:
    if algo_id not in ALGORITHM_REGISTRY:
        raise KeyError(f"Algorithm '{algo_id}' not found.")

    spec = ALGORITHM_REGISTRY[algo_id]
    cat = spec["category"]
    if cat in {"neural_networks", "reinforcement_learning", "dimensionality_reduction"}:
        raise ValueError(f"Evaluation metrics are supported for regression, classification, ensemble, and clustering (got {cat}).")

    X, y, _ = prepare_numeric_xy(entry, task=cat)
    t0 = time.perf_counter()

    if cat == "clustering":
        Xs = StandardScaler().fit_transform(X)
        est = build_estimator(algo_id, params or {})
        labels = est.fit_predict(Xs)
        elapsed = (time.perf_counter() - t0) * 1000
        unique = sorted(int(c) for c in set(labels) if c != -1)
        metrics: Dict[str, Any] = {
            "n_clusters": len(unique),
            "noise_points": int(np.sum(labels == -1)),
            "silhouette": None,
            "davies_bouldin": None,
            "calinski_harabasz": None,
            "inertia": _r(est.inertia_) if hasattr(est, "inertia_") else None,
        }
        if len(unique) >= 2 and len(Xs) > len(unique):
            try:
                metrics["silhouette"] = _r(silhouette_score(Xs, labels))
            except Exception:
                pass
            try:
                metrics["davies_bouldin"] = _r(davies_bouldin_score(Xs, labels))
            except Exception:
                pass
            try:
                metrics["calinski_harabasz"] = _r(calinski_harabasz_score(Xs, labels), 2)
            except Exception:
                pass

        result = {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "task": "clustering",
            "dataset_id": entry.id,
            "dataset_name": entry.name,
            "execution_time_ms": round(elapsed, 2),
            "metrics": metrics,
            "cluster_scatter": {
                "x": [_r(v, 3) for v in Xs[:, 0]],
                "y": [_r(v, 3) for v in (Xs[:, 1] if Xs.shape[1] > 1 else np.zeros(len(Xs)))],
                "labels": [int(c) for c in labels],
            },
        }
        if log_to_db:
            log_experiment("evaluate", entry.id, entry.name, "clustering", algo_id, spec["name"], metrics, elapsed)
        return result

    X_use = X[:, :1] if algo_id == "linear_regression" else X
    strat = None
    if cat in {"classification", "ensemble"} and len(np.unique(y)) > 1:
        if np.min(np.bincount(y)) >= 2:
            strat = y

    X_train, X_test, y_train, y_test = train_test_split(
        X_use,
        y,
        test_size=float(max(0.1, min(0.5, test_size))),
        random_state=random_state,
        stratify=strat,
    )
    est = build_estimator(algo_id, params or {})
    est.fit(X_train, y_train)
    y_pred = est.predict(X_test)
    elapsed = (time.perf_counter() - t0) * 1000

    if cat == "regression":
        mae = mean_absolute_error(y_test, y_pred)
        mse = mean_squared_error(y_test, y_pred)
        rmse = float(np.sqrt(mse))
        r2 = r2_score(y_test, y_pred)
        n, p = X_test.shape[0], X_test.shape[1]
        adj_r2 = 1.0 - (1.0 - r2) * (n - 1) / (n - p - 1) if n > p + 1 else r2
        metrics = {
            "mae": _r(mae),
            "mse": _r(mse),
            "rmse": _r(rmse),
            "r2": _r(r2),
            "adjusted_r2": _r(adj_r2),
        }
        result = {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "task": "regression",
            "dataset_id": entry.id,
            "dataset_name": entry.name,
            "execution_time_ms": round(elapsed, 2),
            "metrics": metrics,
            "residuals": {
                "y_true": [_r(v, 3) for v in y_test],
                "y_pred": [_r(v, 3) for v in y_pred],
                "residual": [_r(v, 3) for v in (y_test - y_pred)],
            },
        }
        if log_to_db:
            log_experiment("evaluate", entry.id, entry.name, "regression", algo_id, spec["name"], metrics, elapsed)
        return result

    # Classification / Ensemble
    classes = np.unique(np.concatenate([y_train, y_test]))
    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
    rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)

    roc_auc_val = None
    roc_data = None
    try:
        if hasattr(est, "predict_proba"):
            proba = est.predict_proba(X_test)
        elif hasattr(est, "decision_function"):
            scores = est.decision_function(X_test)
            if scores.ndim == 1:
                proba = np.column_stack([1.0 / (1.0 + np.exp(scores)), 1.0 / (1.0 + np.exp(-scores))])
            else:
                e = np.exp(scores - np.max(scores, axis=1, keepdims=True))
                proba = e / e.sum(axis=1, keepdims=True)
        else:
            proba = None

        if proba is not None:
            if len(classes) == 2 and proba.shape[1] == 2:
                roc_auc_val = _r(roc_auc_score(y_test, proba[:, 1]))
                fpr, tpr, _ = roc_curve(y_test, proba[:, 1], pos_label=classes[1])
                roc_data = {
                    "fpr": [_r(v, 4) for v in fpr],
                    "tpr": [_r(v, 4) for v in tpr],
                    "auc": roc_auc_val,
                }
            elif len(classes) > 2:
                y_bin = label_binarize(y_test, classes=classes)
                if y_bin.shape[1] == proba.shape[1]:
                    roc_auc_val = _r(roc_auc_score(y_bin, proba, multi_class="ovr", average="weighted"))
                    fpr, tpr, _ = roc_curve(y_bin[:, 0], proba[:, 0])
                    roc_data = {
                        "fpr": [_r(v, 4) for v in fpr],
                        "tpr": [_r(v, 4) for v in tpr],
                        "auc": roc_auc_val,
                        "note": f"Class {classes[0]} vs Rest curve (weighted AUC across all classes)",
                    }
    except Exception:
        pass

    cm = confusion_matrix(y_test, y_pred, labels=classes)
    metrics = {
        "accuracy": _r(acc),
        "precision": _r(prec),
        "recall": _r(rec),
        "f1": _r(f1),
        "roc_auc": roc_auc_val,
    }
    boundary = _compute_decision_boundary_2d(algo_id, params or {}, X_train, y_train)

    result = {
        "algorithm_id": algo_id,
        "name": spec["name"],
        "task": "classification",
        "dataset_id": entry.id,
        "dataset_name": entry.name,
        "execution_time_ms": round(elapsed, 2),
        "metrics": metrics,
        "confusion_matrix": {
            "labels": [str(c) for c in classes],
            "matrix": [[int(v) for v in row] for row in cm.tolist()],
        },
        "roc_curve": roc_data,
        "decision_boundary": boundary,
    }
    if log_to_db:
        log_experiment("evaluate", entry.id, entry.name, "classification", algo_id, spec["name"], metrics, elapsed)
    return result


def run_algorithm_race(
    entry: DatasetEntry,
    algo_ids: List[str],
    test_size: float = 0.2,
    random_state: int = 42,
) -> Dict[str, Any]:
    if not algo_ids:
        raise ValueError("Select at least one algorithm to run a race.")

    results: List[Dict[str, Any]] = []
    errors: List[Dict[str, str]] = []

    task = None
    for aid in algo_ids:
        try:
            res = evaluate_algorithm(
                entry=entry,
                algo_id=aid,
                test_size=test_size,
                random_state=random_state,
                log_to_db=False,
            )
            results.append(res)
            if task is None:
                task = res["task"]
        except Exception as exc:
            errors.append({"algorithm_id": aid, "error": str(exc)})

    if not results:
        raise ValueError(f"All selected algorithms failed: {errors}")

    # Rank by primary metric
    def score_key(r: Dict[str, Any]) -> float:
        m = r["metrics"]
        if r["task"] == "regression":
            return m["r2"] if m.get("r2") is not None else -1e9
        if r["task"] == "clustering":
            return m["silhouette"] if m.get("silhouette") is not None else -1e9
        return m["accuracy"] if m.get("accuracy") is not None else -1e9

    results.sort(key=score_key, reverse=True)
    winner = results[0]

    log_experiment(
        kind="race",
        dataset_id=entry.id,
        dataset_name=entry.name,
        task=winner["task"],
        algorithm_id=winner["algorithm_id"],
        algorithm_name=winner["name"],
        metrics=winner["metrics"],
        execution_time_ms=winner["execution_time_ms"],
        notes=f"Winner of {len(results)}-model race",
    )

    return {
        "dataset_id": entry.id,
        "dataset_name": entry.name,
        "task": winner["task"],
        "winner_id": winner["algorithm_id"],
        "results": results,
        "errors": errors,
    }
