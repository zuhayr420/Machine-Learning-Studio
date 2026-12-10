from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from .store import DatasetEntry


def _safe_float(val: Any) -> Optional[float]:
    if val is None:
        return None
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, 4)
    except Exception:
        return None


def _safe_cell(val: Any) -> Any:
    if pd.isna(val):
        return None
    if isinstance(val, (np.floating, float)):
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, 4)
    if isinstance(val, (np.integer, int)):
        return int(val)
    if isinstance(val, (np.bool_, bool)):
        return bool(val)
    return str(val)


def profile_dataframe(df: pd.DataFrame, preview_rows: int = 20) -> Dict[str, Any]:
    rows, cols = int(df.shape[0]), int(df.shape[1])
    total_missing = int(df.isna().sum().sum())
    duplicate_rows = int(df.duplicated().sum())

    numerical_cols: List[str] = []
    categorical_cols: List[str] = []
    columns_summary: List[Dict[str, Any]] = []

    for col in df.columns:
        s = df[col]
        is_num = bool(pd.api.types.is_numeric_dtype(s) and not pd.api.types.is_bool_dtype(s))
        if is_num:
            numerical_cols.append(str(col))
            mean_val = _safe_float(s.mean()) if s.notna().any() else None
            std_val = _safe_float(s.std()) if s.notna().sum() > 1 else None
            min_val = _safe_float(s.min()) if s.notna().any() else None
            median_val = _safe_float(s.median()) if s.notna().any() else None
            max_val = _safe_float(s.max()) if s.notna().any() else None
        else:
            categorical_cols.append(str(col))
            mean_val = std_val = min_val = median_val = max_val = None

        columns_summary.append(
            {
                "name": str(col),
                "dtype": str(s.dtype),
                "kind": "numerical" if is_num else "categorical",
                "missing": int(s.isna().sum()),
                "unique": int(s.nunique(dropna=True)),
                "mean": mean_val,
                "std": std_val,
                "min": min_val,
                "median": median_val,
                "max": max_val,
            }
        )

    preview = [
        {str(col): _safe_cell(row[col]) for col in df.columns}
        for _, row in df.head(preview_rows).iterrows()
    ]

    return {
        "shape": {"rows": rows, "columns": cols},
        "missing_cells": total_missing,
        "duplicate_rows": duplicate_rows,
        "numerical_columns": numerical_cols,
        "categorical_columns": categorical_cols,
        "columns": columns_summary,
        "preview": preview,
    }


def profile_dataset(entry: DatasetEntry, preview_rows: int = 20) -> Dict[str, Any]:
    prof = profile_dataframe(entry.df, preview_rows=preview_rows)
    return {
        "id": entry.id,
        "name": entry.name,
        "description": entry.description,
        "source": entry.source,
        "task_hint": entry.task_hint,
        "target_column": entry.target_column,
        "feature_columns": entry.feature_columns,
        "meta": entry.meta,
        **prof,
    }


def compute_distribution(entry: DatasetEntry, column: str, bins: int = 20) -> Dict[str, Any]:
    if column not in entry.df.columns:
        raise KeyError(f"Column '{column}' not found in dataset '{entry.id}'.")

    s = entry.df[column].dropna()
    is_num = bool(pd.api.types.is_numeric_dtype(s) and not pd.api.types.is_bool_dtype(s))
    bins = int(max(5, min(60, bins)))

    if is_num and s.nunique() > 0:
        arr = s.to_numpy(dtype=float)
        counts, edges = np.histogram(arr, bins=bins)
        labels = [f"{edges[i]:.2f}" for i in range(len(counts))]
        bin_ranges = [f"[{edges[i]:.2f}, {edges[i+1]:.2f}]" for i in range(len(counts))]
        return {
            "column": column,
            "kind": "numerical",
            "labels": labels,
            "ranges": bin_ranges,
            "counts": [int(c) for c in counts],
            "stats": {
                "count": int(len(arr)),
                "missing": int(entry.df[column].isna().sum()),
                "unique": int(s.nunique()),
                "min": _safe_float(np.min(arr)),
                "median": _safe_float(np.median(arr)),
                "mean": _safe_float(np.mean(arr)),
                "std": _safe_float(np.std(arr)),
                "max": _safe_float(np.max(arr)),
            },
        }
    else:
        vc = s.astype(str).value_counts().head(25)
        return {
            "column": column,
            "kind": "categorical",
            "labels": [str(k) for k in vc.index.tolist()],
            "ranges": [str(k) for k in vc.index.tolist()],
            "counts": [int(v) for v in vc.values.tolist()],
            "stats": {
                "count": int(len(s)),
                "missing": int(entry.df[column].isna().sum()),
                "unique": int(s.nunique()),
                "min": None,
                "median": None,
                "mean": None,
                "std": None,
                "max": None,
            },
        }
