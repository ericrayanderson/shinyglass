"""Plot helpers that follow the glass light and dark appearance."""

from __future__ import annotations

from typing import Any


def _read_input(input: Any, key: str) -> Any:
    """Read ``input[key]`` from a Shiny ``Inputs`` object or a plain mapping."""
    try:
        if key not in input:
            return None
        val = input[key]
    except (KeyError, TypeError):
        return None
    if callable(val):
        try:
            return val()
        except Exception:  # unset inputs raise a silent exception
            return None
    return val


def glass_resolved_preset(input: Any = None, default: str = "light") -> str:
    """Return ``"light"`` or ``"dark"``, resolving ``"auto"`` to what the page shows.

    When the user picks Auto, ``input.preset()`` stays ``"auto"``. The browser
    also reports the resolved look as ``input.glass_resolved_preset()``,
    which this reads first. Falls back to ``preset`` or ``glass_preset``
    inputs, then ``default``.
    """
    if default not in ("light", "dark"):
        raise ValueError('default must be "light" or "dark"')
    if input is None:
        return default
    for key in ("glass_resolved_preset", "preset", "glass_preset"):
        val = _read_input(input, key)
        if val in ("light", "dark"):
            return str(val)
    return default


def glass_plot_colors(
    preset: str | None = None, input: Any = None, surface: str = "clear"
) -> dict[str, str]:
    """Ink, grid, fill and paper colors for a light or dark glass page.

    Returns a dict with ``preset``, ``ink``, ``grid``, ``fill``, ``paper`` and
    ``surface``. When ``preset`` is ``None`` it uses
    :func:`glass_resolved_preset` on ``input``. Use ``surface="opaque"`` for a
    near-solid panel behind dense charts.
    """
    if preset is None:
        preset = glass_resolved_preset(input)
    if preset not in ("light", "dark"):
        raise ValueError('preset must be "light" or "dark"')
    if surface not in ("clear", "opaque"):
        raise ValueError('surface must be "clear" or "opaque"')
    if preset == "dark":
        pal = {
            "preset": "dark",
            "ink": "#f5f5f7",
            "grid": "rgba(245,245,247,0.12)",
            "fill": "#0A84FF",
            "paper": "rgba(0,0,0,0)",
            "surface": surface,
        }
    else:
        pal = {
            "preset": "light",
            "ink": "#1d1d1f",
            "grid": "rgba(29,29,31,0.10)",
            "fill": "#007AFF",
            "paper": "rgba(0,0,0,0)",
            "surface": surface,
        }
    if surface == "opaque":
        pal["paper"] = (
            "rgba(28,28,30,0.94)" if preset == "dark" else "rgba(245,245,247,0.94)"
        )
    return pal


def glass_palette(n=6, type="accessible", preset=None, input=None, reverse=False):
    """Discrete or interpolated hex colors for the resolved appearance."""
    if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= 256:
        raise ValueError("Use an integer from 1 to 256.")
    if not isinstance(reverse, bool):
        raise TypeError("reverse must be a boolean")
    dark = glass_plot_colors(preset, input)["preset"] == "dark"
    ramps = {
        "accessible": ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00",
                       "#56B4E9", "#FFFFFF" if dark else "#222222", "#F0E442"],
        "categorical": (
            ["#74BDFF", "#FF916B", "#48D6AD", "#C5A7FF", "#FFE674", "#F388BF", "#8DE3EF", "#BDC7D2"]
            if dark else
            ["#005CA9", "#AF431D", "#006F57", "#7040B5", "#886300", "#B92272", "#006D88", "#515C6C"]),
        "sequential": (["#37315B", "#365E8F", "#268985", "#76C85B", "#FBE872"] if dark else
                       ["#E6F5FA", "#93D1DD", "#4593C6", "#22569C", "#142654"]),
        "diverging": (["#F7A970", "#B16942", "#444956", "#4F7FBC", "#98D6FF"] if dark else
                      ["#9F381D", "#E89F67", "#F0F1F3", "#72B0D7", "#144885"]),
    }
    if type not in ramps:
        raise ValueError("Unknown palette family")
    ramp = ramps[type]
    if type in ("accessible", "categorical"):
        if n > len(ramp):
            raise ValueError("Discrete palettes support at most eight categories.")
        colors = ramp[:n]
    else:
        rgb = [bytes.fromhex(color[1:]) for color in ramp]
        colors = []
        for k in range(n):
            q, r = divmod(k * (len(ramp) - 1), max(n - 1, 1))
            left, right = rgb[q], rgb[min(q + 1, len(rgb) - 1)]
            channels = [a + (b - a) * r // max(n - 1, 1) for a, b in zip(left, right)]
            colors.append("#" + bytes(channels).hex().upper())
    return colors[::-1] if reverse else colors
