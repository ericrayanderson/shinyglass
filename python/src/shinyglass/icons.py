"""Small local vector icons shared with R."""
import json
import math
from functools import lru_cache

from htmltools import Tag, tags

from ._assets import static_dir


@lru_cache(maxsize=1)
def _paths():
    return json.loads((static_dir() / "outline.json").read_text(encoding="utf-8"))


def glass_icon_names():
    """Return the supported icon names."""
    return list(_paths())


def glass_icon(name, label=None, size=1.2):
    """Return a decorative line icon, or give the image an accessible label."""
    if not isinstance(name, str) or name not in _paths():
        raise ValueError("Select an icon from glass_icon_names()")
    if label is not None:
        if not isinstance(label, str):
            raise ValueError("Supply one text label or None for a decorative icon")
        if not label.strip():
            label = None
    if isinstance(size, bool) or not isinstance(size, (int, float)) or not math.isfinite(size) or size <= 0:
        raise ValueError("Use a positive icon size")
    return tags.svg(Tag("path", d=_paths()[name]), viewBox="0 0 24 24", class_="sg-icon",
                    width=f"{size:g}em", height=f"{size:g}em", focusable="false",
                    fill="none", stroke="currentColor", stroke_linecap="round",
                    stroke_linejoin="round", stroke_width="3.5" if name == "more" else "1.9",
                    aria_hidden="true" if label is None else None,
                    role="img" if label is not None else None, aria_label=label)
