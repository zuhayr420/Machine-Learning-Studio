from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DB_PATH = Path(__file__).resolve().parent.parent / "ml_studio.db"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                kind TEXT NOT NULL,
                dataset_id TEXT NOT NULL,
                dataset_name TEXT NOT NULL,
                task TEXT NOT NULL,
                algorithm_id TEXT NOT NULL,
                algorithm_name TEXT NOT NULL,
                metrics_json TEXT NOT NULL,
                execution_time_ms REAL NOT NULL DEFAULT 0.0,
                notes TEXT DEFAULT ''
            )
            """
        )
        conn.commit()


def log_experiment(
    kind: str,
    dataset_id: str,
    dataset_name: str,
    task: str,
    algorithm_id: str,
    algorithm_name: str,
    metrics: Dict[str, Any],
    execution_time_ms: float = 0.0,
    notes: str = "",
) -> int:
    init_db()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with _connect() as conn:
        cur = conn.execute(
            """
            INSERT INTO experiments (
                created_at, kind, dataset_id, dataset_name, task,
                algorithm_id, algorithm_name, metrics_json, execution_time_ms, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                now,
                kind,
                dataset_id,
                dataset_name,
                task,
                algorithm_id,
                algorithm_name,
                json.dumps(metrics),
                float(execution_time_ms),
                notes,
            ),
        )
        conn.commit()
        return int(cur.lastrowid or 0)


def list_experiments(limit: int = 25) -> List[Dict[str, Any]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            """
            SELECT id, created_at, kind, dataset_id, dataset_name, task,
                   algorithm_id, algorithm_name, metrics_json, execution_time_ms, notes
            FROM experiments
            ORDER BY id DESC
            LIMIT ?
            """,
            (int(max(1, min(100, limit))),),
        ).fetchall()
    out: List[Dict[str, Any]] = []
    for r in rows:
        out.append(
            {
                "id": r["id"],
                "created_at": r["created_at"],
                "kind": r["kind"],
                "dataset_id": r["dataset_id"],
                "dataset_name": r["dataset_name"],
                "task": r["task"],
                "algorithm_id": r["algorithm_id"],
                "algorithm_name": r["algorithm_name"],
                "metrics": json.loads(r["metrics_json"]),
                "execution_time_ms": round(float(r["execution_time_ms"]), 2),
                "notes": r["notes"] or "",
            }
        )
    return out


def delete_experiment(exp_id: int) -> bool:
    init_db()
    with _connect() as conn:
        cur = conn.execute("DELETE FROM experiments WHERE id = ?", (int(exp_id),))
        conn.commit()
        return cur.rowcount > 0
