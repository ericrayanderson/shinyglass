"""Portable, data-only appearance settings for an existing application."""

from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Mapping

from ._assets import static_dir
from ._exchange import read_object, write_object


@lru_cache(maxsize=1)
def _catalog() -> dict:
    return json.loads((static_dir() / "profiles.json").read_text(encoding="utf-8"))


def glass_profiles() -> dict[str, str]:
    """Return built-in profile names and their descriptions."""
    return {key: item["label"] for key, item in _catalog()["profiles"].items()}


def glass_profile(name: str = "system", **kwargs: Any) -> dict[str, Any]:
    """Return reusable settings for glass_app(ui, server, config=...)."""
    profiles = _catalog()["profiles"]
    if not isinstance(name, str) or name not in profiles:
        raise ValueError("Use a name from glass_profiles().")
    return _validate({**profiles[name]["settings"], **kwargs})


def _validate(settings: Mapping[str, Any]) -> dict[str, Any]:
    if not isinstance(settings, Mapping) or not settings:
        raise ValueError("Expected a non-empty object of profile settings.")
    catalog = _catalog()
    for key, value in settings.items():
        if key in catalog["choices"]:
            ok = isinstance(value, str) and value in catalog["choices"][key]
        elif key in catalog["flags"]:
            ok = isinstance(value, bool)
        elif key == "primary":
            ok = isinstance(value, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", value)
        elif key == "intensity":
            ok = type(value) in (float, int) and 0 <= value <= 1
        else:
            ok = False
        if not ok:
            raise ValueError(f"Unknown or invalid profile setting: {key}")
    return dict(settings)


def glass_export_profile(
    profile: Mapping[str, Any] | None = None, file: str | Path | None = None
) -> str:
    """Serialize portable settings and optionally write them to a local file."""
    settings = glass_profile() if profile is None else _validate(profile)
    return write_object({"version": _catalog()["version"], "settings": settings}, file)


def glass_import_profile(
    text: str | None = None, file: str | Path | None = None
) -> dict[str, Any]:
    """Read a versioned R or Python profile from JSON text or a local file."""
    data = read_object(text, file, 16_384)
    if (
        set(data) != {"settings", "version"}
        or type(data["version"]) is not int
        or data["version"] != _catalog()["version"]
    ):
        raise ValueError("Unsupported profile format or version.")
    return _validate(data["settings"])
