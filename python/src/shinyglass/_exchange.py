"""Common JSON file boundary for portable appearance settings."""

from __future__ import annotations

import json
from pathlib import Path


def _unique(pairs):
    data = dict(pairs)
    if len(data) != len(pairs):
        raise ValueError("Duplicate JSON field.")
    return data


def read_object(text: str | None, file: str | Path | None, limit: int) -> dict:
    if (text is None) == (file is None):
        raise ValueError("Supply either text or a file.")
    if file is not None:
        path = Path(file)
        if not path.is_file() or path.stat().st_size > limit:
            raise ValueError(f"Expected a local JSON file up to {limit} bytes.")
        with path.open("rb") as stream:
            text = stream.read(limit + 1).decode("utf-8")
    if not isinstance(text, str) or len(text.encode("utf-8")) > limit:
        raise ValueError(f"Expected a JSON object up to {limit} bytes.")
    try:
        data = json.loads(text, object_pairs_hook=_unique)
    except RecursionError as exc:
        raise ValueError("Invalid JSON object.") from exc
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")
    return data


def write_object(data: dict, file: str | Path | None) -> str:
    text = json.dumps(data, indent=2)
    if file is not None:
        Path(file).write_text(text + "\n", encoding="utf-8")
    return text
