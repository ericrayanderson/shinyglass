"""Read-only Shiny adoption checks and conservative launcher migration."""

from __future__ import annotations

import ast
from codecs import BOM_UTF8
from pathlib import Path
from typing import Any

from htmltools import Tag, TagList

from .adoption import glass_inspect


def _source(path: str | Path) -> tuple[bytes, list[bytes], ast.Module]:
    file = Path(path)
    if file.is_dir():
        file /= "app.py"
    if not file.is_file() or file.suffix != ".py":
        raise ValueError("Supply an existing Python app.py or script.")
    data = file.read_bytes()
    bom = BOM_UTF8 if data.startswith(BOM_UTF8) else b""
    data = data[len(bom):]
    return bom, data.split(b"\n"), ast.parse(data.decode("utf-8"), filename=file.name)


def _launchers(tree: ast.Module) -> tuple[list[ast.expr], bool]:
    """Accept one unambiguous top-level statement with a direct Shiny import."""
    names: set[str] = set()
    modules: set[str] = set()
    blocked = {
        node.id for node in ast.walk(tree)
        if isinstance(node, ast.Name) and isinstance(node.ctx, (ast.Store, ast.Del))
    }
    imported = False
    result: list[ast.expr] = []
    for stmt in tree.body:
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            blocked.add(stmt.name)
        if isinstance(stmt, (ast.ImportFrom, ast.Import)):
            for alias in stmt.names:
                name = alias.asname or alias.name.split(".")[0]
                if isinstance(stmt, ast.Import) and alias.name == "shiny":
                    modules.add(name)
                elif (isinstance(stmt, ast.ImportFrom) and not stmt.level and
                      stmt.module == "shiny" and alias.name == "App"):
                    names.add(name)
                elif (isinstance(stmt, ast.Import) and alias.name == "shinyglass"
                      and name == "shinyglass" and not result):
                    imported = True
                else:
                    blocked.add(name)
            continue
        if (not isinstance(stmt, (ast.Assign, ast.AnnAssign, ast.Expr))
                or stmt.col_offset or not isinstance(stmt.value, ast.Call)):
            continue
        fn = stmt.value.func
        if fn.lineno != fn.end_lineno or fn.lineno != stmt.lineno:
            continue
        direct = isinstance(fn, ast.Name) and fn.id in names - blocked
        attr = (isinstance(fn, ast.Attribute) and fn.attr == "App" and
                isinstance(fn.value, ast.Name) and fn.value.id in modules - blocked)
        if (direct or attr) and "shinyglass" not in blocked:
            result.append(fn)
    return result, imported


def glass_migrate(path: str | Path = ".", output: str | Path | None = None) -> list[dict]:
    """Preview a Shiny Core launcher edit. Optionally write a new UTF-8 file.

    Recognizes imported App and shiny.App calls. The source never runs.
    No existing file is replaced. Review the preview for project-specific imports.
    """
    change = _migration(path)
    if change is None:
        if output is not None:
            raise ValueError("No direct Shiny launcher to migrate. Use glass(ui).")
        return []
    updated, row = change
    if output is not None:
        dest = Path(output)
        if dest.suffix != ".py":
            raise ValueError("Choose a new .py file.")
        with dest.open("xb") as handle:
            handle.write(updated)
    return [row]


def _migration(path: str | Path) -> tuple[bytes, dict] | None:
    bom, lines, tree = _source(path)
    launches, imported = _launchers(tree)
    if not launches:
        return None
    if len(launches) != 1:
        raise ValueError("Multiple launchers found. Change the intended call directly.")
    fn = launches[0]
    i = fn.lineno - 1
    # Python AST columns are byte offsets in UTF-8, including for Unicode IDs.
    line = lines[i]
    new = line[:fn.col_offset] + b"shinyglass.glass_app" + line[fn.end_col_offset:]
    if not imported:
        new = b"import shinyglass" + (b"\r\n" if lines[0].endswith(b"\r") else b"\n") + new
    lines[i] = new
    updated = b"\n".join(lines)
    ast.parse(updated.decode("utf-8"))
    return bom + updated, {
        "line": fn.lineno,
        "before": line.decode().rstrip("\r"),
        "after": new.decode().rstrip("\r"),
    }


def glass_audit(x: Any = ".") -> list[dict]:
    """Inspect a Shiny page, theme, UI factory or Python source without running it."""
    notes: list[dict] = []
    seen: set[str] = set()
    script = isinstance(x, (str, Path))
    source = ("app.py" if Path(x).is_dir() else Path(x).name) if script else "UI"

    def add(check: str, detail: str, line: int | None = None, severity="review"):
        notes.append(dict(source=source, line=line, severity=severity, check=check, detail=detail))

    def check_id(value: Any, line: int | None = None):
        if isinstance(value, str) and value:
            if value in seen:
                add("duplicate-id", f"Repeated literal ID {value}", line)
            seen.add(value)

    def walk(node: Any):
        if isinstance(node, Tag):
            check_id(node.attrs.get("id"))
            walk(node.children)
        if isinstance(node, TagList):
            for el in node:
                walk(el)

    if not script:
        report = glass_inspect(x)
        add(report["strategy"], report["advice"],
            severity="review" if report["strategy"] == "unsupported" else "info")
        walk(x)
        return notes

    _, _, tree = _source(x)
    launches, _ = _launchers(tree)
    calls = [node for node in ast.walk(tree) if isinstance(node, ast.Call)]
    names = [getattr(node.func, "attr", getattr(node.func, "id", "")) for node in calls]
    if {"glass_app", "glass", "glass_theme"}.intersection(names):
        add("installed", "Check the active glass page before adding another.", severity="info")
    elif len(launches) == 1:
        add("launcher", "Replace App with shinyglass.glass_app.", launches[0].lineno, "info")
    else:
        add("page", "Wrap the completed Core UI in glass(ui).", severity="info")
    for node, name in zip(calls, names):
        if name in ("include_css", "style"):
            add("style", "Check custom Bootstrap styles and contrast.", node.lineno)
        if not name.startswith(("input_", "output_")):
            continue
        kw = {part.arg: part.value for part in node.keywords}
        first = kw.get("id", node.args[0] if node.args else None)
        label = kw.get("label", node.args[1] if len(node.args) > 1 else None)
        if isinstance(first, ast.Constant):
            check_id(first.value, node.lineno)
        if (name.startswith("input_") and isinstance(label, ast.Constant)
                and label.value in ("", None)):
            add("label", "Provide a visible label or an accessible name.", node.lineno)
    return notes
