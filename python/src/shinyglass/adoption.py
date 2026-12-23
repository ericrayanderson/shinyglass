"""Apply the adaptive design to an existing Shiny application."""

from __future__ import annotations

import inspect
from copy import copy
from functools import wraps
from typing import Any, Mapping

from htmltools import HTMLDependency, Tag, TagList
from shiny import App, ui as _ui

from ._assets import static_dir
from ._version import __version__
from .theme import GlassTheme, glass_theme


def _body(x: Any) -> Tag | TagList | None:
    if isinstance(x, Tag) and x.name == "html":
        return next(
            (el for el in x.children if isinstance(el, Tag) and el.name == "body"),
            None,
        )
    return x if isinstance(x, (Tag, TagList)) else None


def _children(page: Tag | TagList) -> TagList:
    return page.children if isinstance(page, Tag) else page


def glass_inspect(x: Any) -> dict[str, Any]:
    """Report the native Bootstrap dependency without evaluating UI callbacks."""
    strategy, version = "unsupported", None
    decorated = isinstance(x, (GlassTheme, _LayeredTheme)) or getattr(
        x, "_shinyglass", False
    )
    if isinstance(x, _ui.Theme):
        strategy, version = "overlay", "5"
    elif callable(x):
        strategy = "deferred"
    else:
        body = _body(x)
        if body is not None:
            # A tag tree may be a complete page without a Bootstrap theme.
            strategy = "overlay"
            for el in _children(body):
                if not isinstance(el, HTMLDependency):
                    continue
                if el.name in ("shinyglass", "shinyglass-static"):
                    decorated = True
                if el.name == "bootstrap":
                    version = str(el.version).split(".")[0]
                    strategy = "theme" if version == "5" and el.stylesheet else "overlay"
    return {
        "bootstrap": version,
        "strategy": strategy,
        "decorated": decorated,
        "advice": "Glass is already active." if decorated else {
            "theme": "Apply glass() once to the page.",
            "overlay": "Retain your host theme and check contrast.",
            "deferred": "Inspect the result of the UI function.",
            "unsupported": "Supply a complete Shiny UI or a Shiny Theme.",
        }[strategy],
    }


def _overlay(settings: dict[str, Any]) -> list[HTMLDependency]:
    # Retain the host Bootstrap CSS. Only add component rules and the runtime.
    settings.setdefault("font", "system")
    theme = glass_theme(**settings)
    if "primary" not in settings:
        theme._primary = ""
    rules = HTMLDependency(
        name="shinyglass-overlay",
        version=__version__,
        source={"subdir": str(static_dir())},
        stylesheet={"href": "glass-rules-light.css"},
        all_files=False,
    )
    return [rules, *theme._html_dependencies()[1:]]


class _LayeredTheme(_ui.Theme):
    def __init__(self, host: _ui.Theme, settings: dict[str, Any]):
        super().__init__()
        self._host = host
        self._settings = settings

    def _html_dependencies(self) -> list[HTMLDependency]:
        return [*self._host._html_dependencies(), *_overlay(self._settings)]

    def to_css(self, compile_args=None) -> str:
        return self._host.to_css(compile_args=compile_args) + "\n" + (
            static_dir() / "glass-rules-light.css"
        ).read_text(encoding="utf-8")


def glass(
    x: Any,
    *,
    config: Mapping[str, Any] | None = None,
    strategy: str = "auto",
    **kwargs: Any,
) -> Any:
    """Return a decorated copy of a page, request factory or Shiny Theme.

    Explicit keywords override config. A custom Bootstrap stylesheet stays in
    place. The original tag tree, input IDs and server callbacks stay intact.
    Use strategy="static" to add only external CSS. This option supports
    the adaptive design and the auto, light and dark presets.
    """
    if strategy not in ("auto", "theme", "overlay", "static"):
        raise ValueError("strategy must be 'auto', 'theme', 'overlay' or 'static'")
    info = glass_inspect(x)
    if info["decorated"]:
        return x
    settings = {"design": "adaptive", "preset": "auto", **(config or {}), **kwargs}
    if info["strategy"] == "deferred":
        @wraps(x)
        def wrapped(*a, **kw):
            result = x(*a, **kw)
            if result is None:
                return None
            return glass(result, config=settings, strategy=strategy)

        wrapped._shinyglass = True
        return wrapped
    if strategy == "auto":
        strategy = info["strategy"]
    if strategy == "theme" and info["strategy"] != "theme":
        raise ValueError("Keep the custom Bootstrap stylesheet with strategy='overlay'")
    if isinstance(x, _ui.Theme):
        if strategy == "static":
            raise ValueError("Use strategy='static' on a complete page.")
        return _LayeredTheme(x, settings)
    body = _body(x)
    if body is None or strategy == "unsupported":
        raise ValueError("Expected a Shiny page, a UI function or a Shiny Theme.")
    page = copy(body)
    children = _children(page)
    if strategy == "static":
        if set(settings) - {"preset", "design"} or settings["design"] != "adaptive":
            raise ValueError("Static delivery supports only preset and the adaptive design.")
        preset = settings["preset"]
        if preset not in ("auto", "light", "dark"):
            raise ValueError("preset must be 'auto', 'light' or 'dark'")
        files = [{"href": "glass.css"}]
        if preset != "auto":
            files.append({"href": f"{preset}.css"})
        children.append(HTMLDependency(
            name="shinyglass-static",
            version=__version__,
            source={"subdir": str(static_dir() / "portable")},
            stylesheet=files, all_files=False,
        ))
    elif strategy == "theme":
        index = next(
            i for i, dep in enumerate(children)
            if isinstance(dep, HTMLDependency) and dep.name == "bootstrap"
        )
        # Drop only the stock CSS. Keep Shiny's JS, version and dependencies.
        bootstrap = copy(children[index])
        bootstrap.stylesheet = []
        children[index] = bootstrap
        children[index + 1:index + 1] = glass_theme(**settings)._html_dependencies()
    else:
        children.extend(_overlay(settings))
    if body is x:
        return page
    result = copy(x)
    index = next(i for i, el in enumerate(x.children) if el is body)
    result.children[index] = page
    return result


def glass_app(
    ui: Any,
    server: Any,
    *,
    config: Mapping[str, Any] | None = None,
    strategy: str = "auto",
    **kwargs: Any,
) -> App:
    """Use in place of App(ui, server). Forward Shiny options unchanged."""
    app_args = {
        key: kwargs.pop(key)
        for key in inspect.signature(App).parameters
        if key in kwargs
    }
    return App(glass(ui, config=config, strategy=strategy, **kwargs), server, **app_args)
