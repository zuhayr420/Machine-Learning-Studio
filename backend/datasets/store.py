from __future__ import annotations

import io
import uuid
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn import datasets as sk_datasets


@dataclass
class DatasetEntry:
    id: str
    name: str
    description: str
    source: str  # "builtin" | "synthetic" | "upload" | "preprocessed"
    task_hint: str  # "classification" | "regression" | "clustering"
    df: pd.DataFrame
    target_column: Optional[str] = None
    feature_columns: List[str] = field(default_factory=list)
    meta: Dict[str, Any] = field(default_factory=dict)


BUILTIN_CATALOG: List[Dict[str, Any]] = [
    {
        "id": "iris",
        "name": "Iris",
        "source": "builtin",
        "task_hint": "classification",
        "description": "Classic 3-class botanical classification dataset (4 sepal/petal measurements, 150 samples).",
    },
    {
        "id": "wine",
        "name": "Wine",
        "source": "builtin",
        "task_hint": "classification",
        "description": "Chemical analysis of 3 wine cultivars across 13 continuous features (178 samples).",
    },
    {
        "id": "breast_cancer",
        "name": "Breast Cancer",
        "source": "builtin",
        "task_hint": "classification",
        "description": "Wisconsin diagnostic tumor classification (malignant vs benign, 30 features, 569 samples).",
    },
    {
        "id": "diabetes",
        "name": "Diabetes",
        "source": "builtin",
        "task_hint": "regression",
        "description": "Disease progression regression dataset (10 baseline clinical variables, 442 samples).",
    },
    {
        "id": "california_housing",
        "name": "California Housing",
        "source": "builtin",
        "task_hint": "regression",
        "description": "Median house values across California districts (8 socioeconomic/geographic features).",
    },
    {
        "id": "digits",
        "name": "Digits",
        "source": "builtin",
        "task_hint": "classification",
        "description": "Handwritten digit recognition (8×8 flattened pixel intensities, 10 classes, 1797 samples).",
    },
    {
        "id": "moons",
        "name": "Moons (Synthetic)",
        "source": "synthetic",
        "task_hint": "classification",
        "description": "Two interleaving half-circles for non-linear classification and SVM/MLP boundary demos.",
    },
    {
        "id": "circles",
        "name": "Circles (Synthetic)",
        "source": "synthetic",
        "task_hint": "classification",
        "description": "Concentric rings testing radial separability, Kernel PCA, and neural networks.",
    },
    {
        "id": "blobs",
        "name": "Blobs (Synthetic)",
        "source": "synthetic",
        "task_hint": "clustering",
        "description": "Isotropic Gaussian clusters ideal for K-Means, GMM, Hierarchical, and DBSCAN.",
    },
    {
        "id": "linear_synthetic",
        "name": "Linear Regression (Synthetic)",
        "source": "synthetic",
        "task_hint": "regression",
        "description": "Clean 1D linear trend with controllable Gaussian noise for gradient descent visualization.",
    },
]


def _bunch_to_entry(
    dataset_id: str,
    name: str,
    description: str,
    task_hint: str,
    bunch: Any,
    target_col: str = "target",
    map_target_names: bool = False,
) -> DatasetEntry:
    feature_names = [str(c) for c in bunch.feature_names]
    df = pd.DataFrame(bunch.data, columns=feature_names)
    target_series = bunch.target
    if map_target_names and hasattr(bunch, "target_names") and bunch.target_names is not None:
        names = [str(n) for n in bunch.target_names]
        df[target_col] = [names[int(i)] for i in target_series]
    else:
        df[target_col] = target_series
    return DatasetEntry(
        id=dataset_id,
        name=name,
        description=description,
        source="builtin",
        task_hint=task_hint,
        df=df,
        target_column=target_col,
        feature_columns=feature_names,
    )


def _load_california_housing() -> DatasetEntry:
    try:
        bunch = sk_datasets.fetch_california_housing(as_frame=True)
        df = bunch.frame.copy()
        # Subsample deterministically to 2000 rows so interactive plots stay snappy while preserving structure
        if len(df) > 2000:
            df = df.sample(n=2000, random_state=42).reset_index(drop=True)
        target_col = "MedHouseVal"
        features = [c for c in df.columns if c != target_col]
        return DatasetEntry(
            id="california_housing",
            name="California Housing",
            description="Median house values across California districts (2,000-row deterministic sample of 20,640).",
            source="builtin",
            task_hint="regression",
            df=df,
            target_column=target_col,
            feature_columns=features,
            meta={"note": "Deterministic 2,000-row sample from sklearn California Housing dataset."},
        )
    except Exception:
        # Offline fallback with identical schema so UI remains functional
        rng = np.random.default_rng(42)
        n = 800
        med_inc = rng.lognormal(1.2, 0.45, n).clip(0.5, 15.0)
        house_age = rng.integers(1, 52, n).astype(float)
        ave_rooms = (3.5 + 0.6 * med_inc + rng.normal(0, 0.8, n)).clip(1.5, 12.0)
        ave_bedrms = (ave_rooms * rng.uniform(0.16, 0.25, n)).clip(0.6, 3.0)
        population = rng.lognormal(7.0, 0.6, n).clip(50, 8000)
        ave_occup = rng.normal(3.0, 0.7, n).clip(1.2, 6.5)
        latitude = rng.uniform(32.5, 42.0, n)
        longitude = -114.3 - (latitude - 32.5) * 0.9 + rng.normal(0, 0.8, n)
        med_house_val = (
            0.42 * med_inc + 0.012 * house_age - 0.08 * ave_occup + 0.05 * ave_rooms + rng.normal(0.4, 0.35, n)
        ).clip(0.2, 5.0)
        df = pd.DataFrame(
            {
                "MedInc": med_inc,
                "HouseAge": house_age,
                "AveRooms": ave_rooms,
                "AveBedrms": ave_bedrms,
                "Population": population,
                "AveOccup": ave_occup,
                "Latitude": latitude,
                "Longitude": longitude,
                "MedHouseVal": med_house_val,
            }
        )
        return DatasetEntry(
            id="california_housing",
            name="California Housing",
            description="California housing schema fallback (offline synthetic proxy matching 8 features).",
            source="synthetic",
            task_hint="regression",
            df=df,
            target_column="MedHouseVal",
            feature_columns=[c for c in df.columns if c != "MedHouseVal"],
            meta={"offline_fallback": True},
        )


def generate_synthetic(
    kind: str,
    n_samples: int = 300,
    noise: float = 0.15,
    centers: int = 3,
    random_state: int = 42,
) -> DatasetEntry:
    n_samples = int(max(40, min(2000, n_samples)))
    noise = float(max(0.0, min(1.5, noise)))
    centers = int(max(2, min(6, centers)))

    if kind == "moons":
        X, y = sk_datasets.make_moons(n_samples=n_samples, noise=noise, random_state=random_state)
        df = pd.DataFrame({"x1": X[:, 0], "x2": X[:, 1], "target": y})
        return DatasetEntry(
            id="moons",
            name="Moons (Synthetic)",
            description=f"Two interleaving half-circles (n={n_samples}, noise={noise:.2f}).",
            source="synthetic",
            task_hint="classification",
            df=df,
            target_column="target",
            feature_columns=["x1", "x2"],
            meta={"n_samples": n_samples, "noise": noise, "random_state": random_state},
        )
    if kind == "circles":
        X, y = sk_datasets.make_circles(
            n_samples=n_samples, noise=noise, factor=0.5, random_state=random_state
        )
        df = pd.DataFrame({"x1": X[:, 0], "x2": X[:, 1], "target": y})
        return DatasetEntry(
            id="circles",
            name="Circles (Synthetic)",
            description=f"Concentric circles (n={n_samples}, noise={noise:.2f}, factor=0.5).",
            source="synthetic",
            task_hint="classification",
            df=df,
            target_column="target",
            feature_columns=["x1", "x2"],
            meta={"n_samples": n_samples, "noise": noise, "random_state": random_state},
        )
    if kind == "blobs":
        X, y = sk_datasets.make_blobs(
            n_samples=n_samples,
            centers=centers,
            cluster_std=max(0.25, noise * 5.0),
            random_state=random_state,
        )
        df = pd.DataFrame({"x1": X[:, 0], "x2": X[:, 1], "cluster": y})
        return DatasetEntry(
            id="blobs",
            name="Blobs (Synthetic)",
            description=f"Gaussian blobs (n={n_samples}, centers={centers}, std={max(0.25, noise * 5.0):.2f}).",
            source="synthetic",
            task_hint="clustering",
            df=df,
            target_column="cluster",
            feature_columns=["x1", "x2"],
            meta={"n_samples": n_samples, "centers": centers, "noise": noise, "random_state": random_state},
        )
    if kind == "linear_synthetic":
        rng = np.random.default_rng(random_state)
        x = rng.uniform(-5, 5, n_samples)
        y = 2.4 * x + 1.5 + rng.normal(0, max(0.2, noise * 12.0), n_samples)
        df = pd.DataFrame({"x": x, "y": y})
        return DatasetEntry(
            id="linear_synthetic",
            name="Linear Regression (Synthetic)",
            description=f"Synthetic line y = 2.4x + 1.5 + ε (n={n_samples}, σ={max(0.2, noise * 12.0):.2f}).",
            source="synthetic",
            task_hint="regression",
            df=df,
            target_column="y",
            feature_columns=["x"],
            meta={"n_samples": n_samples, "noise": noise, "random_state": random_state},
        )
    raise ValueError(f"Unknown synthetic dataset kind: {kind}")


class DatasetStore:
    def __init__(self) -> None:
        self._cache: Dict[str, DatasetEntry] = {}
        self.active_id: str = "iris"
        self.active_split: Optional[Dict[str, Any]] = None

    def list_catalog(self) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        for meta in BUILTIN_CATALOG:
            entry = dict(meta)
            entry["active"] = entry["id"] == self.active_id
            items.append(entry)
        for ds_id, ds in self._cache.items():
            if ds.source in {"upload", "preprocessed"}:
                items.append(
                    {
                        "id": ds.id,
                        "name": ds.name,
                        "source": ds.source,
                        "task_hint": ds.task_hint,
                        "description": ds.description,
                        "rows": int(ds.df.shape[0]),
                        "cols": int(ds.df.shape[1]),
                        "active": ds.id == self.active_id,
                    }
                )
        return items

    def get(self, dataset_id: str) -> DatasetEntry:
        if dataset_id in self._cache:
            return self._cache[dataset_id]
        entry = self._load_builtin(dataset_id)
        self._cache[dataset_id] = entry
        return entry

    def get_active(self) -> DatasetEntry:
        return self.get(self.active_id)

    def set_active(self, dataset_id: str) -> DatasetEntry:
        entry = self.get(dataset_id)
        self.active_id = entry.id
        return entry

    def register_synthetic(
        self, kind: str, n_samples: int = 300, noise: float = 0.15, centers: int = 3, random_state: int = 42
    ) -> DatasetEntry:
        entry = generate_synthetic(kind, n_samples=n_samples, noise=noise, centers=centers, random_state=random_state)
        self._cache[entry.id] = entry
        self.active_id = entry.id
        return entry

    def register_upload(self, filename: str, content: bytes, target_column: Optional[str] = None) -> DatasetEntry:
        try:
            df = pd.read_csv(io.BytesIO(content))
        except Exception as exc:
            raise ValueError(f"Failed to parse CSV file: {exc}") from exc

        if df.empty or df.shape[1] == 0:
            raise ValueError("Uploaded CSV is empty.")

        clean_name = filename.rsplit(".", 1)[0].strip() or "uploaded_dataset"
        ds_id = f"upload_{uuid.uuid4().hex[:8]}"

        target_col = target_column if (target_column and target_column in df.columns) else df.columns[-1]
        features = [c for c in df.columns if c != target_col]

        # Infer task hint
        target_series = df[target_col]
        if not pd.api.types.is_numeric_dtype(target_series) or target_series.nunique(dropna=True) <= 15:
            task_hint = "classification"
        else:
            task_hint = "regression"

        entry = DatasetEntry(
            id=ds_id,
            name=clean_name,
            description=f"Uploaded CSV ({filename}) — {df.shape[0]} rows × {df.shape[1]} columns.",
            source="upload",
            task_hint=task_hint,
            df=df,
            target_column=target_col,
            feature_columns=features,
            meta={"filename": filename},
        )
        self._cache[ds_id] = entry
        self.active_id = ds_id
        return entry

    def register_preprocessed(
        self,
        base_entry: DatasetEntry,
        df: pd.DataFrame,
        target_column: Optional[str],
        feature_columns: List[str],
        pipeline_summary: List[str],
    ) -> DatasetEntry:
        ds_id = f"prep_{base_entry.id}_{uuid.uuid4().hex[:6]}"
        entry = DatasetEntry(
            id=ds_id,
            name=f"{base_entry.name} [Preprocessed]",
            description=f"Derived from {base_entry.name} via preprocessing pipeline ({len(pipeline_summary)} steps).",
            source="preprocessed",
            task_hint=base_entry.task_hint,
            df=df.copy(),
            target_column=target_column,
            feature_columns=feature_columns,
            meta={"parent_id": base_entry.id, "steps": pipeline_summary},
        )
        self._cache[ds_id] = entry
        self.active_id = ds_id
        return entry

    def _load_builtin(self, dataset_id: str) -> DatasetEntry:
        if dataset_id == "iris":
            return _bunch_to_entry(
                "iris",
                "Iris",
                "Classic 3-class botanical classification dataset (4 sepal/petal measurements, 150 samples).",
                "classification",
                sk_datasets.load_iris(),
                map_target_names=False,
            )
        if dataset_id == "wine":
            return _bunch_to_entry(
                "wine",
                "Wine",
                "Chemical analysis of 3 wine cultivars across 13 continuous features (178 samples).",
                "classification",
                sk_datasets.load_wine(),
                map_target_names=False,
            )
        if dataset_id == "breast_cancer":
            return _bunch_to_entry(
                "breast_cancer",
                "Breast Cancer",
                "Wisconsin diagnostic tumor classification (malignant vs benign, 30 features, 569 samples).",
                "classification",
                sk_datasets.load_breast_cancer(),
                map_target_names=False,
            )
        if dataset_id == "diabetes":
            return _bunch_to_entry(
                "diabetes",
                "Diabetes",
                "Disease progression regression dataset (10 baseline clinical variables, 442 samples).",
                "regression",
                sk_datasets.load_diabetes(),
            )
        if dataset_id == "california_housing":
            return _load_california_housing()
        if dataset_id == "digits":
            bunch = sk_datasets.load_digits()
            return _bunch_to_entry(
                "digits",
                "Digits",
                "Handwritten digit recognition (8×8 flattened pixel intensities, 10 classes, 1797 samples).",
                "classification",
                bunch,
            )
        if dataset_id in {"moons", "circles", "blobs", "linear_synthetic"}:
            return generate_synthetic(dataset_id)
        raise KeyError(f"Dataset '{dataset_id}' not found.")


store = DatasetStore()
