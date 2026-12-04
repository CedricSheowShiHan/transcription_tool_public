"""Run history: reads what cleaner/agent/memo have already written to runs/, for the UI's
history view. Writes nothing - commit() in agent.py and memo.py own that.
"""
import json
from pathlib import Path

from agent import _run_dir
from cleaner import RUNS_DIR


def _read_json(d: Path, name: str) -> dict | None:
    p = d / name
    if not p.is_file():
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return None


def _read_text(d: Path, name: str) -> str | None:
    p = d / name
    if not p.is_file():
        return None
    try:
        return p.read_text(encoding="utf-8")
    except OSError:
        return None


def _summary(d: Path) -> dict | None:
    meta = _read_json(d, "meta.json")
    if meta is None:
        return None
    actions = _read_json(d, "actions.json")
    memo = _read_json(d, "memo.json")
    failed = meta.get("failed_chunks") or []
    status = "exception" if failed else "completed" if actions else "cleaned"
    return {
        "id": d.name,
        "filename": meta.get("filename", ""),
        "timestamp": meta.get("timestamp", ""),
        "model": meta.get("model", ""),
        "chunks": meta.get("chunks", 0),
        "chunks_done": meta.get("chunks_done", 0),
        "failed_chunks": failed,
        "flag_count": meta.get("flags", 0),
        "tokens": meta.get("tokens", {"input": 0, "output": 0}),
        "elapsed_s": meta.get("elapsed_s", 0),
        "status": status,
        "items": len(actions["items"]) if actions else 0,
        "questions": len(actions["questions"]) if actions else 0,
        "decisions": len(memo["decisions"]) if memo else 0,
        "has_memo": memo is not None,
    }


def list_runs() -> list[dict]:
    """Newest first - the directory name is a sortable timestamp prefix."""
    if not RUNS_DIR.is_dir():
        return []
    dirs = sorted((p for p in RUNS_DIR.iterdir() if p.is_dir()), reverse=True)
    return [s for d in dirs if (s := _summary(d)) is not None]


def get_run(run: str) -> dict:
    """Everything known about one run: meta, cleaned text, flags, approved items/memo."""
    d = _run_dir(run)
    meta = _read_json(d, "meta.json") or {}
    return {
        **(_summary(d) or {}),
        "meta": meta,
        "input": _read_text(d, "input.txt") or "",
        "output": _read_text(d, "output.txt") or "",
        "flags": _read_json(d, "flags.json") or [],
        "actions": _read_json(d, "actions.json"),
        "memo": _read_json(d, "memo.json"),
    }
