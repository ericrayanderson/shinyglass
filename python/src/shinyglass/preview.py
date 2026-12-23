"""Run a local Shiny Core app with the proposed one-line edit in memory."""

from __future__ import annotations

import ast
import importlib.util
import os
from pathlib import Path
import sys
from typing import Any

import shiny

from .audit import _migration


def glass_preview(path: str | Path = ".", **kwargs: Any) -> None:
    """Run a trusted app.py with glass, leaving its source untouched.

    The script must assign a single Shiny Core App to `app`. Pass run_app
    options such as port and launch_browser by name. Restart the preview to
    pick up edits. The app and its imports execute normally and can have side
    effects. Use glass_migrate to inspect the edit without running any code.
    """
    file = Path(path).resolve()
    if file.is_dir():
        file /= "app.py"
    change = _migration(file)
    if change is None:
        raise ValueError("No direct Shiny App to preview. Use glass(ui).")
    if kwargs.get("reload") or kwargs.get("factory") or kwargs.get("workers", 1) != 1:
        raise ValueError("Preview runs once in this process. Restart to pick up edits.")
    source, _ = change
    tree = ast.parse(source, filename=str(file))
    if not any(_is_app_assignment(stmt) for stmt in tree.body):
        raise ValueError("The preview file must assign the direct App call to app.")
    # Preserve __file__, sibling imports and module lookups (e.g. dataclasses).
    spec = importlib.util.spec_from_file_location(f"_shinyglass_preview_{id(tree)}", file)
    if spec is None or spec.loader is None:
        raise ValueError("Supply an existing Python app.py or script.")
    module = importlib.util.module_from_spec(spec)
    original = Path.cwd()
    search = list(sys.path)
    bytecode = sys.dont_write_bytecode
    loaded = set(sys.modules)
    sys.modules[spec.name] = module
    try:
        os.chdir(file.parent)
        sys.dont_write_bytecode = True
        sys.path.insert(0, str(file.parent))
        exec(compile(tree, str(file), "exec", dont_inherit=True), vars(module))
        if not isinstance(getattr(module, "app", None), shiny.App):
            raise ValueError("The preview file must define a Shiny app named app.")
        shiny.run_app(module.app, **kwargs)
    finally:
        sys.modules.pop(spec.name, None)
        sys.path[:] = search
        sys.dont_write_bytecode = bytecode
        os.chdir(original)
        # A later preview may have different local helpers with identical names.
        # Leave dependencies and modules imported by the caller in place.
        for name in set(sys.modules) - loaded:
            local = getattr(sys.modules.get(name), "__file__", None)
            if isinstance(local, str):
                location = Path(local)
                if (location.is_relative_to(file.parent)
                        and "site-packages" not in location.parts
                        and "dist-packages" not in location.parts):
                    sys.modules.pop(name, None)


def _is_app_assignment(stmt: ast.stmt) -> bool:
    if not isinstance(stmt, (ast.Assign, ast.AnnAssign)) or not isinstance(stmt.value, ast.Call):
        return False
    fn = stmt.value.func
    targets = stmt.targets if isinstance(stmt, ast.Assign) else [stmt.target]
    return (
        isinstance(fn, ast.Attribute)
        and isinstance(fn.value, ast.Name)
        and fn.value.id == "shinyglass"
        and fn.attr == "glass_app"
        and any(isinstance(t, ast.Name) and t.id == "app" for t in targets)
    )
