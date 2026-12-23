"""Local mesh generation and validated photo settings."""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Sequence


def _image_url(image: str | None) -> str | None:
    if image is None or image == "":
        return None
    if not isinstance(image, str):
        raise ValueError("Expected an image URL or glass_wallpaper().")
    image = image.strip()
    image = re.sub(r"""^url\((['"]?)(.*)\1\)$""", r"\2", image)
    if re.search(r"""["'<>\\\x00-\x1F\x7F]""", image) or not re.match(
        r"^(?:https?://[^/\s]+|data:image/|/(?!/)|\./)", image, re.I
    ):
        raise ValueError("Use a site-relative path, http(s) URL or image data URI.")
    return image


@dataclass(frozen=True)
class _Wallpaper:
    image: str | None
    tokens: dict[str, str]


def glass_wallpaper(
    image: str | None = None,
    blur: float | None = None,
    brightness: float | None = None,
    colors: Sequence[str] | None = None,
    seed: int = 42,
) -> _Wallpaper:
    """Return a wallpaper setting for glass_app, glass or glass_theme.

    Supply a photo URL or omit it for a deterministic three-color mesh.
    Blur is in CSS pixels and brightness is a multiplier. Check rendered
    contrast over custom images in both light and dark appearance.
    """
    image = _image_url(image)
    mesh = image is None
    if blur is None:
        blur = 0 if mesh else 48
    if brightness is None:
        brightness = 1 if mesh else 0.92
    if type(blur) not in (float, int) or not 0 <= blur <= 80:
        raise ValueError("Use a blur from 0 to 80.")
    if type(brightness) not in (float, int) or not 0.4 <= brightness <= 1.6:
        raise ValueError("Use a brightness from 0.4 to 1.6.")
    if type(seed) is not int or not 0 <= seed <= 1_000_000:
        raise ValueError("Use an integer seed from 0 to 1000000.")
    tokens = {
        "--glass-wallpaper-blur": f"{blur:g}px",
        "--glass-wallpaper-brightness": f"{brightness:g}",
    }
    if not mesh and colors is not None:
        raise ValueError("Choose a photo or a mesh.")
    if mesh:
        if colors is None:
            colors = ("#007AFF", "#AF52DE", "#30B87A")
        if not isinstance(colors, Sequence) or len(colors) != 3 or not all(
            isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in colors
        ):
            raise ValueError("Use three six-digit hex colors.")
        state = seed + 1

        def offset(start, span):
            nonlocal state
            state = state * 48271 % 2147483647
            return start + state % span

        for i, color in enumerate(colors):
            x = offset((0, 70, 25)[i], (30, 31, 51)[i])
            y = offset((0, 12, 72)[i], (32, 39, 29)[i])
            tokens[f"--glass-mesh-color-{i + 1}"] = color
            tokens[f"--glass-mesh-at-{i + 1}"] = f"{x}% {y}%"
    return _Wallpaper(image, tokens)
