"""Standalone Shiny applications with interchangeable launchers."""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Optional, Union

from shiny import App

_ROOT = Path(__file__).with_name("starters")


def glass_demo(
    name: Optional[str] = None,
    plain: bool = False,
    file: Optional[Union[Path, str]] = None,
) -> Union[list[dict[str, str]], App, Path]:
    """List starters, return a runnable App, or save a standalone script.

    Use glass_demo("weather").run() to launch a local example. The plain
    version imports App directly from shiny and has no shinyglass dependency.
    """
    with (_ROOT / "catalog.csv").open(encoding="utf-8", newline="") as data:
        catalog = list(csv.DictReader(data))
    if name is None and file is None:
        return catalog
    if not isinstance(name, str) or name not in {item["name"] for item in catalog}:
        raise ValueError("Choose a starter name from glass_demo().")
    if not isinstance(plain, bool):
        raise TypeError("plain must be a bool.")
    script = _ROOT / (name + ".py")
    code = script.read_text(encoding="utf-8")
    if plain:
        line = "from shinyglass import glass_app as App"
        if code.count(line) != 1:
            raise RuntimeError("Expected one starter import.")
        code = code.replace(line, "from shiny import App")
    if file is not None:
        output = Path(file)
        if output.suffix.lower() != ".py":
            raise ValueError("Choose a new .py file.")
        with output.open("x", encoding="utf-8", newline="\n") as dest:
            dest.write(code)
        return output
    # Run only the installed script selected by the catalog. User-supplied
    # paths are write-only and never read or executed.
    scope = {"__name__": "shinyglass.starters." + name, "__file__": str(script)}
    exec(compile(code, str(script), "exec", dont_inherit=True), scope)
    return scope["app"]
