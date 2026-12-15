from __future__ import annotations

import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, AgglomerativeClustering, KMeans, MeanShift
from sklearn.decomposition import KernelPCA, PCA
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis, QuadraticDiscriminantAnalysis
from sklearn.ensemble import (
    AdaBoostClassifier,
    BaggingClassifier,
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
    StackingClassifier,
    VotingClassifier,
)
from sklearn.linear_model import (
    ElasticNet,
    Lasso,
    LinearRegression,
    LogisticRegression,
    Perceptron,
    Ridge,
)
from sklearn.manifold import TSNE
from sklearn.metrics import (
    accuracy_score,
    calinski_harabasz_score,
    davies_bouldin_score,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    silhouette_score,
)
from sklearn.mixture import GaussianMixture
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import LabelEncoder, PolynomialFeatures, StandardScaler
from sklearn.svm import SVC, SVR
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

from backend.datasets.store import DatasetEntry
from .registry import ALGORITHM_REGISTRY


def prepare_numeric_xy(
    entry: DatasetEntry,
    task: str,
    target_column: Optional[str] = None,
) -> Tuple[np.ndarray, Optional[np.ndarray], List[str]]:
    df = entry.df.copy()
    tcol = target_column or entry.target_column
    if tcol and tcol not in df.columns:
        tcol = None

    feat_cols = [c for c in df.columns if c != tcol]
    X_df = df[feat_cols].copy()

    # Encode any non-numeric features cleanly
    for col in X_df.columns:
        if not pd.api.types.is_numeric_dtype(X_df[col]):
            X_df[col] = LabelEncoder().fit_transform(X_df[col].fillna("missing").astype(str))
        else:
            X_df[col] = X_df[col].fillna(X_df[col].median() if X_df[col].notna().any() else 0.0)

    X = X_df.to_numpy(dtype=float)

    if task in {"clustering", "dimensionality_reduction"}:
        y = None
        if tcol is not None:
            ys = df[tcol]
            if not pd.api.types.is_numeric_dtype(ys):
                y = LabelEncoder().fit_transform(ys.fillna("missing").astype(str))
            else:
                y = ys.fillna(0).to_numpy()
        return X, y, list(X_df.columns)

    if tcol is None:
        raise ValueError("Selected dataset has no target column for supervised learning.")

    y_raw = df[tcol]
    if task in {"classification", "ensemble"}:
        if pd.api.types.is_numeric_dtype(y_raw) and y_raw.nunique(dropna=True) > 20:
            # Discretize continuous target into quartiles so users can test classifiers on any dataset
            y = pd.qcut(y_raw.fillna(y_raw.median()), q=4, labels=False, duplicates="drop").to_numpy(dtype=int)
        else:
            y = LabelEncoder().fit_transform(y_raw.fillna("missing").astype(str))
    else:
        if not pd.api.types.is_numeric_dtype(y_raw):
            y = LabelEncoder().fit_transform(y_raw.fillna("missing").astype(str)).astype(float)
        else:
            y = y_raw.fillna(y_raw.median() if y_raw.notna().any() else 0.0).to_numpy(dtype=float)

    return X, y, list(X_df.columns)


def build_estimator(algo_id: str, params: Dict[str, Any]) -> Any:
    p = {**ALGORITHM_REGISTRY[algo_id]["default_params"], **(params or {})}

    # Regression
    if algo_id in {"linear_regression", "multiple_linear_regression"}:
        return LinearRegression()
    if algo_id == "polynomial_regression":
        deg = int(max(2, min(5, p.get("degree", 2))))
        return make_pipeline(StandardScaler(), PolynomialFeatures(degree=deg), LinearRegression())
    if algo_id == "ridge_regression":
        return make_pipeline(StandardScaler(), Ridge(alpha=float(p.get("alpha", 1.0))))
    if algo_id == "lasso_regression":
        return make_pipeline(StandardScaler(), Lasso(alpha=float(p.get("alpha", 0.1)), max_iter=5000))
    if algo_id == "elastic_net":
        return make_pipeline(
            StandardScaler(),
            ElasticNet(
                alpha=float(p.get("alpha", 0.1)),
                l1_ratio=float(p.get("l1_ratio", 0.5)),
                max_iter=5000,
            ),
        )
    if algo_id == "decision_tree_reg":
        return DecisionTreeRegressor(max_depth=int(p.get("max_depth", 5)), random_state=42)
    if algo_id == "random_forest_reg":
        return RandomForestRegressor(
            n_estimators=int(p.get("n_estimators", 80)),
            max_depth=int(p.get("max_depth", 8)),
            random_state=42,
        )
    if algo_id == "gradient_boosting_reg":
        return GradientBoostingRegressor(
            n_estimators=int(p.get("n_estimators", 80)),
            learning_rate=float(p.get("learning_rate", 0.1)),
            max_depth=int(p.get("max_depth", 3)),
            random_state=42,
        )
    if algo_id == "svr":
        return make_pipeline(
            StandardScaler(),
            SVR(C=float(p.get("C", 1.0)), epsilon=float(p.get("epsilon", 0.1)), kernel=str(p.get("kernel", "rbf"))),
        )
    if algo_id == "knn_reg":
        return make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=int(p.get("n_neighbors", 5))))

    # Classification
    if algo_id == "logistic_regression":
        return make_pipeline(StandardScaler(), LogisticRegression(C=float(p.get("C", 1.0)), max_iter=1000))
    if algo_id == "knn_clf":
        return make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=int(p.get("n_neighbors", 5))))
    if algo_id == "decision_tree_clf":
        return DecisionTreeClassifier(
            max_depth=int(p.get("max_depth", 4)),
            criterion=str(p.get("criterion", "gini")),
            random_state=42,
        )
    if algo_id == "random_forest_clf":
        return RandomForestClassifier(
            n_estimators=int(p.get("n_estimators", 80)),
            max_depth=int(p.get("max_depth", 8)),
            random_state=42,
        )
    if algo_id == "svm":
        return make_pipeline(
            StandardScaler(),
            SVC(C=float(p.get("C", 1.0)), kernel=str(p.get("kernel", "rbf")), probability=True, random_state=42),
        )
    if algo_id == "naive_bayes":
        return GaussianNB()
    if algo_id == "gradient_boosting_clf":
        return GradientBoostingClassifier(
            n_estimators=int(p.get("n_estimators", 80)),
            learning_rate=float(p.get("learning_rate", 0.1)),
            random_state=42,
        )
    if algo_id == "adaboost":
        return AdaBoostClassifier(
            n_estimators=int(p.get("n_estimators", 50)),
            learning_rate=float(p.get("learning_rate", 1.0)),
            random_state=42,
        )
    if algo_id == "lda":
        return make_pipeline(StandardScaler(), LinearDiscriminantAnalysis())
    if algo_id == "qda":
        return make_pipeline(StandardScaler(), QuadraticDiscriminantAnalysis(reg_param=0.05))
    if algo_id == "perceptron_clf":
        return make_pipeline(StandardScaler(), Perceptron(max_iter=int(p.get("max_iter", 1000)), random_state=42))

    # Ensemble
    if algo_id == "bagging":
        return BaggingClassifier(n_estimators=int(p.get("n_estimators", 40)), random_state=42)
    if algo_id == "voting":
        return VotingClassifier(
            estimators=[
                ("lr", make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))),
                ("rf", RandomForestClassifier(n_estimators=50, random_state=42)),
                ("svc", make_pipeline(StandardScaler(), SVC(probability=True, random_state=42))),
            ],
            voting="soft",
        )
    if algo_id == "stacking":
        return StackingClassifier(
            estimators=[
                ("rf", RandomForestClassifier(n_estimators=40, random_state=42)),
                ("knn", make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))),
                ("nb", GaussianNB()),
            ],
            final_estimator=make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),
        )

    # Clustering
    if algo_id == "kmeans":
        return KMeans(n_clusters=int(p.get("n_clusters", 3)), random_state=42, n_init=10)
    if algo_id == "hierarchical":
        return AgglomerativeClustering(n_clusters=int(p.get("n_clusters", 3)), linkage=str(p.get("linkage", "ward")))
    if algo_id == "dbscan":
        return DBSCAN(eps=float(p.get("eps", 0.5)), min_samples=int(p.get("min_samples", 5)))
    if algo_id == "gmm":
        return GaussianMixture(n_components=int(p.get("n_components", 3)), random_state=42)
    if algo_id == "mean_shift":
        return MeanShift()

    # Dimensionality reduction
    if algo_id == "pca":
        return PCA(n_components=int(p.get("n_components", 2)), random_state=42)
    if algo_id == "kernel_pca":
        return KernelPCA(n_components=int(p.get("n_components", 2)), kernel=str(p.get("kernel", "rbf")))
    if algo_id == "tsne":
        return TSNE(n_components=2, perplexity=int(p.get("perplexity", 30)), random_state=42, max_iter=500)

    raise ValueError(f"Algorithm '{algo_id}' is not directly executable via sklearn wrapper.")


def execute_algorithm(
    entry: DatasetEntry,
    algo_id: str,
    params: Optional[Dict[str, Any]] = None,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Dict[str, Any]:
    if algo_id not in ALGORITHM_REGISTRY:
        raise KeyError(f"Algorithm '{algo_id}' not found in registry.")

    spec = ALGORITHM_REGISTRY[algo_id]
    category = spec["category"]

    if category in {"neural_networks", "reinforcement_learning"}:
        return {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "category": category,
            "message": "Open this algorithm in Interactive Playground for live step-by-step tracing.",
            "playground_id": spec["playground_id"],
            "metrics": {},
            "execution_time_ms": 0.0,
        }

    X, y, feature_names = prepare_numeric_xy(entry, task=category)
    t0 = time.perf_counter()

    if category == "dimensionality_reduction":
        Xs = StandardScaler().fit_transform(X)
        # Keep t-SNE snappy on large datasets
        if algo_id == "tsne" and len(Xs) > 500:
            Xs = Xs[:500]
            y = y[:500] if y is not None else None
        est = build_estimator(algo_id, params or {})
        if algo_id == "tsne":
            est.set_params(perplexity=min(int(est.perplexity), max(5, len(Xs) // 4)))
        Z = est.fit_transform(Xs)
        elapsed = (time.perf_counter() - t0) * 1000
        metrics: Dict[str, Any] = {"components": int(Z.shape[1]), "samples": int(Z.shape[0])}
        if hasattr(est, "explained_variance_ratio_"):
            metrics["explained_variance_total"] = round(float(np.sum(est.explained_variance_ratio_)), 4)
        return {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "category": category,
            "execution_time_ms": round(elapsed, 2),
            "metrics": metrics,
            "embedding": {
                "x": np.round(Z[:, 0], 4).tolist(),
                "y": np.round(Z[:, 1], 4).tolist() if Z.shape[1] > 1 else [0.0] * len(Z),
                "labels": [int(v) if isinstance(v, (int, np.integer)) else float(v) for v in y] if y is not None else None,
            },
        }

    if category == "clustering":
        Xs = StandardScaler().fit_transform(X)
        est = build_estimator(algo_id, params or {})
        labels = est.fit_predict(Xs)
        elapsed = (time.perf_counter() - t0) * 1000
        unique = set(int(c) for c in labels if c != -1)
        metrics = {"n_clusters_found": len(unique), "noise_points": int(np.sum(labels == -1))}
        if len(unique) >= 2 and len(Xs) > len(unique):
            try:
                metrics["silhouette"] = round(float(silhouette_score(Xs, labels)), 4)
            except Exception:
                pass
            try:
                metrics["davies_bouldin"] = round(float(davies_bouldin_score(Xs, labels)), 4)
            except Exception:
                pass
            try:
                metrics["calinski_harabasz"] = round(float(calinski_harabasz_score(Xs, labels)), 2)
            except Exception:
                pass
        if hasattr(est, "inertia_"):
            metrics["inertia"] = round(float(est.inertia_), 4)
        return {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "category": category,
            "execution_time_ms": round(elapsed, 2),
            "metrics": metrics,
            "labels": [int(c) for c in labels],
            "points_2d": {
                "x": np.round(Xs[:, 0], 4).tolist(),
                "y": np.round(Xs[:, 1], 4).tolist() if Xs.shape[1] > 1 else [0.0] * len(Xs),
            },
        }

    # Supervised regression / classification / ensemble
    X_use = X[:, :1] if algo_id == "linear_regression" else X
    stratify = y if category in {"classification", "ensemble"} and len(np.unique(y)) > 1 and np.min(np.bincount(y)) >= 2 else None
    X_train, X_test, y_train, y_test = train_test_split(
        X_use, y, test_size=float(max(0.1, min(0.5, test_size))), random_state=random_state, stratify=stratify
    )
    est = build_estimator(algo_id, params or {})
    est.fit(X_train, y_train)
    y_pred = est.predict(X_test)
    elapsed = (time.perf_counter() - t0) * 1000

    if category == "regression":
        mae = mean_absolute_error(y_test, y_pred)
        mse = mean_squared_error(y_test, y_pred)
        rmse = float(np.sqrt(mse))
        r2 = r2_score(y_test, y_pred)
        n, p = X_test.shape[0], X_test.shape[1]
        adj_r2 = 1 - (1 - r2) * (n - 1) / (n - p - 1) if n > p + 1 else r2
        return {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "category": category,
            "execution_time_ms": round(elapsed, 2),
            "metrics": {
                "mae": round(float(mae), 4),
                "mse": round(float(mse), 4),
                "rmse": round(float(rmse), 4),
                "r2": round(float(r2), 4),
                "adjusted_r2": round(float(adj_r2), 4),
            },
            "predictions": {
                "y_true": np.round(y_test, 4).tolist(),
                "y_pred": np.round(y_pred, 4).tolist(),
                "residuals": np.round(y_test - y_pred, 4).tolist(),
            },
        }
    else:
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
        rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)
        f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)
        return {
            "algorithm_id": algo_id,
            "name": spec["name"],
            "category": category,
            "execution_time_ms": round(elapsed, 2),
            "metrics": {
                "accuracy": round(float(acc), 4),
                "precision": round(float(prec), 4),
                "recall": round(float(rec), 4),
                "f1": round(float(f1), 4),
            },
            "feature_count": int(X_use.shape[1]),
        }
