from __future__ import annotations

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, MinMaxScaler, StandardScaler

from backend.datasets.profiler import profile_dataframe
from backend.datasets.store import DatasetEntry, store


def apply_preprocessing(
    entry: DatasetEntry,
    config: Dict[str, Any],
    commit_as_active: bool = False,
) -> Dict[str, Any]:
    df_before = entry.df.copy()
    before_profile = profile_dataframe(df_before, preview_rows=15)

    df = df_before.copy()
    steps_log: List[str] = []

    target_col: Optional[str] = config.get("target_column") or entry.target_column
    selected_features: Optional[List[str]] = config.get("feature_columns")

    if target_col and target_col not in df.columns:
        target_col = None

    if selected_features:
        valid_features = [c for c in selected_features if c in df.columns and c != target_col]
        keep_cols = valid_features + ([target_col] if target_col else [])
        if keep_cols:
            df = df[keep_cols].copy()
            steps_log.append(f"Selected {len(valid_features)} feature column(s)")
    else:
        valid_features = [c for c in df.columns if c != target_col]

    # 1. Duplicate removal
    if config.get("remove_duplicates", False):
        dup_count = int(df.duplicated().sum())
        df = df.drop_duplicates().reset_index(drop=True)
        steps_log.append(f"Removed {dup_count} duplicate row(s)")

    # 2. Missing value handling
    missing_strategy = config.get("missing_strategy", "none")  # none | drop | mean | median | mode
    if missing_strategy != "none":
        before_na = int(df.isna().sum().sum())
        if missing_strategy == "drop":
            df = df.dropna().reset_index(drop=True)
            steps_log.append(f"Dropped rows with missing values ({before_na} missing cell(s) cleared)")
        elif missing_strategy == "mean":
            for col in df.columns:
                if pd.api.types.is_numeric_dtype(df[col]) and df[col].isna().any():
                    df[col] = df[col].fillna(df[col].mean())
                elif df[col].isna().any():
                    mode_vals = df[col].mode(dropna=True)
                    if len(mode_vals) > 0:
                        df[col] = df[col].fillna(mode_vals.iloc[0])
            steps_log.append(f"Imputed missing values with mean/mode fallback ({before_na} cell(s))")
        elif missing_strategy == "median":
            for col in df.columns:
                if pd.api.types.is_numeric_dtype(df[col]) and df[col].isna().any():
                    df[col] = df[col].fillna(df[col].median())
                elif df[col].isna().any():
                    mode_vals = df[col].mode(dropna=True)
                    if len(mode_vals) > 0:
                        df[col] = df[col].fillna(mode_vals.iloc[0])
            steps_log.append(f"Imputed missing values with median/mode fallback ({before_na} cell(s))")
        elif missing_strategy == "mode":
            for col in df.columns:
                if df[col].isna().any():
                    mode_vals = df[col].mode(dropna=True)
                    if len(mode_vals) > 0:
                        df[col] = df[col].fillna(mode_vals.iloc[0])
            steps_log.append(f"Imputed missing values with mode ({before_na} cell(s))")

    # 3. Outlier detection / removal
    outlier_method = config.get("outlier_method", "none")  # none | iqr | zscore
    outlier_threshold = float(config.get("outlier_threshold", 1.5 if outlier_method == "iqr" else 3.0))
    outliers_detected = 0
    if outlier_method in {"iqr", "zscore"} and len(df) > 4:
        num_cols = [
            c for c in df.columns if c != target_col and pd.api.types.is_numeric_dtype(df[c])
        ]
        if num_cols:
            mask = pd.Series(False, index=df.index)
            for col in num_cols:
                s = df[col].astype(float)
                if outlier_method == "iqr":
                    q1, q3 = s.quantile(0.25), s.quantile(0.75)
                    iqr = q3 - q1
                    if iqr > 0:
                        low, high = q1 - outlier_threshold * iqr, q3 + outlier_threshold * iqr
                        mask |= (s < low) | (s > high)
                else:
                    std = s.std()
                    if std and std > 0:
                        z = (s - s.mean()).abs() / std
                        mask |= z > outlier_threshold
            outliers_detected = int(mask.sum())
            if config.get("remove_outliers", True) and outliers_detected < len(df) - 5:
                df = df.loc[~mask].reset_index(drop=True)
                steps_log.append(
                    f"Removed {outliers_detected} outlier row(s) via {outlier_method.upper()} (threshold={outlier_threshold})"
                )
            else:
                steps_log.append(
                    f"Flagged {outliers_detected} outlier row(s) via {outlier_method.upper()} (threshold={outlier_threshold})"
                )

    # 4. Categorical encoding
    encoding = config.get("encoding", "none")  # none | label | onehot
    if encoding in {"label", "onehot"}:
        cat_cols = [
            c
            for c in df.columns
            if c != target_col and not pd.api.types.is_numeric_dtype(df[c])
        ]
        if cat_cols:
            if encoding == "label":
                for col in cat_cols:
                    le = LabelEncoder()
                    df[col] = le.fit_transform(df[col].astype(str))
                steps_log.append(f"Label-encoded {len(cat_cols)} categorical column(s)")
            else:
                df = pd.get_dummies(df, columns=cat_cols, dtype=int)
                steps_log.append(f"One-hot encoded {len(cat_cols)} categorical column(s)")

    # 5. Scaling
    scaler_type = config.get("scaler", "none")  # none | standard | minmax
    if scaler_type in {"standard", "minmax"} and len(df) > 1:
        feature_num_cols = [
            c for c in df.columns if c != target_col and pd.api.types.is_numeric_dtype(df[c])
        ]
        if feature_num_cols:
            scaler = StandardScaler() if scaler_type == "standard" else MinMaxScaler()
            scaled = scaler.fit_transform(df[feature_num_cols].fillna(0.0).to_numpy(dtype=float))
            df[feature_num_cols] = np.round(scaled, 6)
            label = "StandardScaler (μ=0, σ=1)" if scaler_type == "standard" else "MinMaxScaler ([0, 1])"
            steps_log.append(f"Applied {label} to {len(feature_num_cols)} numerical feature(s)")

    # 6. Train-test split summary
    test_size = float(max(0.1, min(0.5, config.get("test_size", 0.2))))
    random_state = int(config.get("random_state", 42))
    split_info = None
    if len(df) >= 10:
        idx = np.arange(len(df))
        train_idx, test_idx = train_test_split(idx, test_size=test_size, random_state=random_state)
        split_info = {
            "test_size": test_size,
            "train_rows": int(len(train_idx)),
            "test_rows": int(len(test_idx)),
            "random_state": random_state,
        }
        steps_log.append(
            f"Prepared train/test split: {len(train_idx)} train / {len(test_idx)} test ({int(test_size * 100)}% test)"
        )

    after_profile = profile_dataframe(df, preview_rows=15)
    final_features = [c for c in df.columns if c != target_col]

    new_dataset_id = None
    if commit_as_active:
        new_entry = store.register_preprocessed(
            base_entry=entry,
            df=df,
            target_column=target_col,
            feature_columns=final_features,
            pipeline_summary=steps_log,
        )
        store.active_split = split_info
        new_dataset_id = new_entry.id

    diff = {
        "rows_delta": after_profile["shape"]["rows"] - before_profile["shape"]["rows"],
        "cols_delta": after_profile["shape"]["columns"] - before_profile["shape"]["columns"],
        "missing_delta": after_profile["missing_cells"] - before_profile["missing_cells"],
        "duplicates_delta": after_profile["duplicate_rows"] - before_profile["duplicate_rows"],
        "outliers_detected": outliers_detected,
    }

    return {
        "dataset_id": new_dataset_id or entry.id,
        "committed": commit_as_active,
        "target_column": target_col,
        "feature_columns": final_features,
        "steps_applied": steps_log,
        "diff": diff,
        "split": split_info,
        "before": before_profile,
        "after": after_profile,
    }
