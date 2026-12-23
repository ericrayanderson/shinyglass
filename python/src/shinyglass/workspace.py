"""Optional user-controlled layouts and keyboard access."""

from __future__ import annotations

import re

from htmltools import HTMLDependency, tags

from ._assets import runtime_dir
from ._version import __version__


def glass_dashboard(*children, id=None, label="Dashboard", columns=2, keys=None, persist=False):
    """Allow moving panels by drag, button or keyboard.

    Set id, keys and persist=True to save just the order on this URL path.
    Use public labels for keys. Reset clears the browser's saved order.
    """
    if isinstance(columns, bool) or not isinstance(columns, int) or not 1 <= columns <= 4:
        raise ValueError("Choose from 1 to 4 columns.")
    return _layout(children, "dashboard", id, label, columns, keys, persist)


def glass_shortcut(control, key):
    """Activate a button or focus an input using Mod+Enter or Mod+Shift+Enter."""
    if not isinstance(key, str) or not re.fullmatch(r"Mod\+(Shift\+)?([A-Za-z0-9/]|Enter)", key):
        raise ValueError("Use a shortcut such as Mod+Enter or Mod+Shift+Enter.")
    return tags.div(_dependency(), control, class_="sg-key-command", data_sg_chord=key)


def _layout(children, kind, id, label, columns, keys, persist):
    if not children:
        raise ValueError("Add at least one item.")
    if not isinstance(persist, bool):
        raise ValueError("persist must be True or False.")
    if (id is not None or persist) and (
        not isinstance(id, str) or not id or re.search(r"\s", id)
    ):
        raise ValueError("Supply a unique layout id without spaces.")
    if keys is None and not persist:
        keys = [f"Item {i + 1}" for i in range(len(children))]
    if (
        not isinstance(keys, (list, tuple))
        or len(keys) != len(children)
        or not all(isinstance(key, str) and key.strip() for key in keys)
        or len(set(keys)) != len(keys)
    ):
        raise ValueError("Use a unique key for every item.")
    group = "sg-layout-list" + (" sg-toolbar sg-group" if kind == "toolbar" else "")
    items = [tags.div(child, class_="sg-layout-item", data_sg_key=key)
             for key, child in zip(keys, children)]
    return tags.div(
        _dependency(), tags.div(*items, class_=group),
        id=id, class_=f"sg-layout sg-layout-{kind}", role="group", aria_label=label,
        data_sg_columns=str(columns) if columns else None,
        data_sg_save="true" if persist else None,
    )


def _dependency():
    return HTMLDependency(
        name="shinyglass-workspace", version=__version__,
        source={"subdir": str(runtime_dir())},
        script={"src": "glass-workspace.js"},
        stylesheet={"href": "glass-workspace.css"}, all_files=False,
    )
