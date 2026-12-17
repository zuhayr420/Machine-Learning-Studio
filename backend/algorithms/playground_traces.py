from __future__ import annotations

import copy
import math
from typing import Any, Dict, List, Optional, Tuple

import numpy as np


def _round(v: float, nd: int = 4) -> float:
    f = float(v)
    if math.isnan(f) or math.isinf(f):
        return 0.0
    return round(f, nd)


def trace_linear_regression_gd(
    n_samples: int = 60,
    learning_rate: float = 0.05,
    epochs: int = 45,
    noise: float = 1.2,
    seed: int = 42,
) -> Dict[str, Any]:
    rng = np.random.default_rng(seed)
    n_samples = int(max(20, min(200, n_samples)))
    epochs = int(max(5, min(120, epochs)))
    lr = float(max(0.001, min(0.25, learning_rate)))

    x = np.linspace(-3.0, 3.0, n_samples)
    y = 2.1 * x + 1.2 + rng.normal(0.0, float(max(0.1, min(5.0, noise))), n_samples)

    theta_0 = -1.5
    theta_1 = -0.8
    m = float(n_samples)

    steps: List[Dict[str, Any]] = []
    for epoch in range(epochs):
        y_hat = theta_0 + theta_1 * x
        residuals = y_hat - y
        mse = float(np.mean(residuals ** 2))
        grad_0 = float((2.0 / m) * np.sum(residuals))
        grad_1 = float((2.0 / m) * np.sum(residuals * x))

        steps.append(
            {
                "step": epoch,
                "label": f"Epoch {epoch}",
                "theta_0": _round(theta_0),
                "theta_1": _round(theta_1),
                "mse": _round(mse),
                "grad_0": _round(grad_0),
                "grad_1": _round(grad_1),
                "predictions": [_round(v, 3) for v in y_hat],
                "residuals": [_round(v, 3) for v in (y - y_hat)],
            }
        )

        theta_0 -= lr * grad_0
        theta_1 -= lr * grad_1

    return {
        "algorithm": "linear_regression",
        "title": "Linear Regression · Batch Gradient Descent",
        "params": {
            "n_samples": n_samples,
            "learning_rate": lr,
            "epochs": epochs,
            "noise": noise,
        },
        "data": {
            "x": [_round(v, 3) for v in x],
            "y": [_round(v, 3) for v in y],
            "line_x": [-3.0, 3.0],
        },
        "steps": steps,
    }


def _compute_elbow_curve(X: np.ndarray, max_k: int = 8, seed: int = 42) -> List[Dict[str, Any]]:
    curve: List[Dict[str, Any]] = []
    rng = np.random.default_rng(seed)
    n = len(X)
    for k in range(1, max_k + 1):
        idx = rng.choice(n, size=k, replace=False)
        centroids = X[idx].copy()
        for _ in range(25):
            dists = np.linalg.norm(X[:, None, :] - centroids[None, :, :], axis=2)
            labels = np.argmin(dists, axis=1)
            new_c = np.array(
                [X[labels == j].mean(axis=0) if np.any(labels == j) else centroids[j] for j in range(k)]
            )
            if np.allclose(new_c, centroids, atol=1e-4):
                break
            centroids = new_c
        dists = np.linalg.norm(X[:, None, :] - centroids[None, :, :], axis=2)
        labels = np.argmin(dists, axis=1)
        wcss = float(sum(np.sum((X[labels == j] - centroids[j]) ** 2) for j in range(k)))
        curve.append({"k": k, "wcss": _round(wcss, 3)})
    return curve


def trace_kmeans(
    n_samples: int = 120,
    k: int = 3,
    max_iters: int = 15,
    seed: int = 42,
) -> Dict[str, Any]:
    rng = np.random.default_rng(seed)
    n_samples = int(max(30, min(300, n_samples)))
    k = int(max(2, min(6, k)))
    max_iters = int(max(3, min(30, max_iters)))

    # Generate well-separated synthetic Gaussian clusters
    true_centers = rng.uniform(-4.5, 4.5, size=(max(k, 3), 2))
    per = n_samples // len(true_centers)
    chunks = [rng.normal(loc=c, scale=0.85, size=(per, 2)) for c in true_centers]
    X = np.vstack(chunks)

    # Random initial centroids far from optimum for clear animation
    init_idx = rng.choice(len(X), size=k, replace=False)
    centroids = X[init_idx].copy()

    steps: List[Dict[str, Any]] = []
    for it in range(max_iters):
        dists = np.linalg.norm(X[:, None, :] - centroids[None, :, :], axis=2)
        labels = np.argmin(dists, axis=1)
        wcss = float(sum(np.sum((X[labels == j] - centroids[j]) ** 2) for j in range(k)))
        counts = [int(np.sum(labels == j)) for j in range(k)]

        steps.append(
            {
                "step": it,
                "label": f"Iteration {it}",
                "phase": "Assign & Measure WCSS",
                "centroids": [[_round(c[0], 3), _round(c[1], 3)] for c in centroids],
                "assignments": [int(l) for l in labels],
                "wcss": _round(wcss, 3),
                "cluster_counts": counts,
                "shift": 0.0,
            }
        )

        new_centroids = np.array(
            [X[labels == j].mean(axis=0) if np.any(labels == j) else centroids[j] for j in range(k)]
        )
        shift = float(np.linalg.norm(new_centroids - centroids))
        steps[-1]["shift"] = _round(shift, 4)

        if shift < 1e-4:
            break
        centroids = new_centroids

    elbow = _compute_elbow_curve(X, max_k=min(8, max(5, k + 3)), seed=seed)

    return {
        "algorithm": "kmeans",
        "title": "K-Means Clustering · Lloyd's Algorithm",
        "params": {"n_samples": len(X), "k": k, "max_iters": max_iters},
        "data": {
            "x": [_round(v, 3) for v in X[:, 0]],
            "y": [_round(v, 3) for v in X[:, 1]],
        },
        "elbow": elbow,
        "steps": steps,
    }


def _sigmoid(z: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(z, -25.0, 25.0)))


def trace_linear_classifier(
    mode: str = "logistic_regression",  # logistic_regression | perceptron
    n_samples: int = 90,
    learning_rate: float = 0.25,
    epochs: int = 40,
    seed: int = 42,
) -> Dict[str, Any]:
    rng = np.random.default_rng(seed)
    n_samples = int(max(30, min(200, n_samples)))
    epochs = int(max(5, min(100, epochs)))
    lr = float(max(0.01, min(1.5, learning_rate)))

    half = n_samples // 2
    c0 = rng.normal(loc=[-1.6, -1.2], scale=0.85, size=(half, 2))
    c1 = rng.normal(loc=[1.6, 1.3], scale=0.85, size=(n_samples - half, 2))
    X = np.vstack([c0, c1])
    y = np.array([0] * half + [1] * (n_samples - half), dtype=float)

    w = np.array([-0.6, 0.9], dtype=float)
    b = 0.2
    x_min, x_max = float(X[:, 0].min() - 0.8), float(X[:, 0].max() + 0.8)

    steps: List[Dict[str, Any]] = []
    for epoch in range(epochs):
        z = X @ w + b
        if mode == "perceptron":
            preds = (z >= 0.0).astype(float)
            err = y - preds
            loss = float(np.sum(err != 0))
            acc = float(np.mean(preds == y))
            grad_w = -np.mean(err[:, None] * X, axis=0)
            grad_b = -float(np.mean(err))
        else:
            p = _sigmoid(z)
            eps = 1e-7
            loss = float(-np.mean(y * np.log(p + eps) + (1.0 - y) * np.log(1.0 - p + eps)))
            preds = (p >= 0.5).astype(float)
            acc = float(np.mean(preds == y))
            diff = p - y
            grad_w = (X.T @ diff) / len(X)
            grad_b = float(np.mean(diff))

        # Decision boundary w0 * x + w1 * y + b = 0
        if abs(w[1]) > 1e-4:
            by0 = -(w[0] * x_min + b) / w[1]
            by1 = -(w[0] * x_max + b) / w[1]
            boundary = {"x": [_round(x_min, 3), _round(x_max, 3)], "y": [_round(by0, 3), _round(by1, 3)]}
        else:
            bx = -b / (w[0] if abs(w[0]) > 1e-4 else 1e-4)
            boundary = {"x": [_round(bx, 3), _round(bx, 3)], "y": [-4.0, 4.0]}

        steps.append(
            {
                "step": epoch,
                "label": f"Epoch {epoch}",
                "w1": _round(w[0]),
                "w2": _round(w[1]),
                "bias": _round(b),
                "loss": _round(loss),
                "accuracy": _round(acc),
                "grad_w1": _round(grad_w[0]),
                "grad_w2": _round(grad_w[1]),
                "boundary": boundary,
            }
        )

        if mode == "perceptron":
            for i in range(len(X)):
                pred_i = 1.0 if (np.dot(w, X[i]) + b) >= 0.0 else 0.0
                update = lr * 0.25 * (y[i] - pred_i)
                if update != 0.0:
                    w += update * X[i]
                    b += update
        else:
            w -= lr * grad_w
            b -= lr * grad_b

    return {
        "algorithm": mode,
        "title": (
            "Perceptron · Online Linear Classifier"
            if mode == "perceptron"
            else "Logistic Regression · Cross-Entropy GD"
        ),
        "params": {"n_samples": len(X), "learning_rate": lr, "epochs": epochs},
        "data": {
            "x1": [_round(v, 3) for v in X[:, 0]],
            "x2": [_round(v, 3) for v in X[:, 1]],
            "y": [int(v) for v in y],
            "x_range": [_round(x_min, 3), _round(x_max, 3)],
            "y_range": [_round(float(X[:, 1].min() - 0.8), 3), _round(float(X[:, 1].max() + 0.8), 3)],
        },
        "steps": steps,
    }


def _impurity(y: np.ndarray, criterion: str) -> float:
    if len(y) == 0:
        return 0.0
    _, counts = np.unique(y, return_counts=True)
    probs = counts / counts.sum()
    if criterion == "entropy":
        return float(-np.sum(probs * np.log2(probs + 1e-12)))
    return float(1.0 - np.sum(probs ** 2))


def trace_decision_tree(
    criterion: str = "gini",  # gini | entropy
    max_depth: int = 3,
    n_samples: int = 90,
    seed: int = 42,
) -> Dict[str, Any]:
    criterion = criterion if criterion in {"gini", "entropy"} else "gini"
    max_depth = int(max(1, min(4, max_depth)))
    rng = np.random.default_rng(seed)

    # Structured 2D 3-class dataset so splits are interpretable
    per = max(15, n_samples // 3)
    c0 = rng.normal(loc=[-1.8, 1.5], scale=0.75, size=(per, 2))
    c1 = rng.normal(loc=[1.7, 1.4], scale=0.75, size=(per, 2))
    c2 = rng.normal(loc=[0.0, -1.6], scale=0.8, size=(per, 2))
    X = np.vstack([c0, c1, c2])
    y = np.array([0] * per + [1] * per + [2] * per, dtype=int)
    feature_names = ["x₁", "x₂"]

    node_counter = 0
    tree_root: Dict[str, Any] = {
        "id": node_counter,
        "depth": 0,
        "samples": int(len(y)),
        "impurity": _round(_impurity(y, criterion)),
        "prediction": int(np.bincount(y).argmax()),
        "class_counts": [int(np.sum(y == k)) for k in range(3)],
        "feature": None,
        "threshold": None,
        "gain": 0.0,
        "left": None,
        "right": None,
    }

    steps: List[Dict[str, Any]] = []
    splits_lines: List[Dict[str, Any]] = []

    def record(note: str, active_id: int, gain: float = 0.0, threshold: Optional[float] = None, feat: Optional[str] = None, imp_before: float = 0.0, imp_after: float = 0.0) -> None:
        steps.append(
            {
                "step": len(steps),
                "label": f"Step {len(steps)}",
                "active_node_id": active_id,
                "note": note,
                "criterion": criterion,
                "feature": feat,
                "threshold": _round(threshold) if threshold is not None else None,
                "impurity_before": _round(imp_before),
                "impurity_after": _round(imp_after),
                "gain": _round(gain),
                "splits": copy.deepcopy(splits_lines),
                "tree": copy.deepcopy(tree_root),
            }
        )

    record(
        f"Initialized root node with {len(y)} samples ({criterion.upper()} = {_impurity(y, criterion):.3f}).",
        0,
        imp_before=_impurity(y, criterion),
        imp_after=_impurity(y, criterion),
    )

    queue: List[Tuple[Dict[str, Any], np.ndarray, np.ndarray, Tuple[float, float, float, float]]] = [
        (tree_root, X, y, (float(X[:, 0].min() - 0.5), float(X[:, 0].max() + 0.5), float(X[:, 1].min() - 0.5), float(X[:, 1].max() + 0.5)))
    ]

    while queue:
        node, Xn, yn, bounds = queue.pop(0)
        parent_imp = _impurity(yn, criterion)
        if node["depth"] >= max_depth or parent_imp <= 0.01 or len(yn) < 6:
            continue

        best_gain = 0.0
        best_feat = -1
        best_thresh = 0.0
        best_mask = None
        best_child_imp = parent_imp

        for f_idx in range(2):
            vals = np.unique(Xn[:, f_idx])
            if len(vals) < 2:
                continue
            thresholds = (vals[:-1] + vals[1:]) / 2.0
            for thr in thresholds:
                mask = Xn[:, f_idx] <= thr
                nl, nr = int(mask.sum()), int((~mask).sum())
                if nl < 2 or nr < 2:
                    continue
                il = _impurity(yn[mask], criterion)
                ir = _impurity(yn[~mask], criterion)
                weighted = (nl / len(yn)) * il + (nr / len(yn)) * ir
                gain = parent_imp - weighted
                if gain > best_gain:
                    best_gain = gain
                    best_feat = f_idx
                    best_thresh = float(thr)
                    best_mask = mask
                    best_child_imp = weighted

        if best_feat == -1 or best_mask is None or best_gain < 0.01:
            continue

        node["feature"] = feature_names[best_feat]
        node["threshold"] = _round(best_thresh, 3)
        node["gain"] = _round(best_gain)

        xl, yl = Xn[best_mask], yn[best_mask]
        xr, yr = Xn[~best_mask], yn[~best_mask]

        node_counter += 1
        left_id = node_counter
        node["left"] = {
            "id": left_id,
            "depth": node["depth"] + 1,
            "samples": int(len(yl)),
            "impurity": _round(_impurity(yl, criterion)),
            "prediction": int(np.bincount(yl, minlength=3).argmax()),
            "class_counts": [int(np.sum(yl == k)) for k in range(3)],
            "feature": None,
            "threshold": None,
            "gain": 0.0,
            "left": None,
            "right": None,
        }

        node_counter += 1
        right_id = node_counter
        node["right"] = {
            "id": right_id,
            "depth": node["depth"] + 1,
            "samples": int(len(yr)),
            "impurity": _round(_impurity(yr, criterion)),
            "prediction": int(np.bincount(yr, minlength=3).argmax()),
            "class_counts": [int(np.sum(yr == k)) for k in range(3)],
            "feature": None,
            "threshold": None,
            "gain": 0.0,
            "left": None,
            "right": None,
        }

        x0, x1, y0, y1 = bounds
        if best_feat == 0:
            splits_lines.append({"x": [_round(best_thresh, 3), _round(best_thresh, 3)], "y": [_round(y0, 3), _round(y1, 3)]})
            left_bounds = (x0, best_thresh, y0, y1)
            right_bounds = (best_thresh, x1, y0, y1)
        else:
            splits_lines.append({"x": [_round(x0, 3), _round(x1, 3)], "y": [_round(best_thresh, 3), _round(best_thresh, 3)]})
            left_bounds = (x0, x1, y0, best_thresh)
            right_bounds = (x0, x1, best_thresh, y1)

        record(
            f"Split Node #{node['id']} on {feature_names[best_feat]} ≤ {best_thresh:.2f} (gain = {best_gain:.3f}).",
            node["id"],
            gain=best_gain,
            threshold=best_thresh,
            feat=feature_names[best_feat],
            imp_before=parent_imp,
            imp_after=best_child_imp,
        )

        queue.append((node["left"], xl, yl, left_bounds))
        queue.append((node["right"], xr, yr, right_bounds))

    return {
        "algorithm": "decision_tree",
        "title": f"Decision Tree · Greedy {criterion.upper()} Splitting",
        "params": {"criterion": criterion, "max_depth": max_depth, "n_samples": len(y)},
        "data": {
            "x1": [_round(v, 3) for v in X[:, 0]],
            "x2": [_round(v, 3) for v in X[:, 1]],
            "y": [int(v) for v in y],
        },
        "steps": steps,
    }
