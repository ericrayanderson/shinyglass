"""Extract an accent from a logo, measure contrast and exchange CSS tokens."""

from __future__ import annotations

import math
import re
from pathlib import Path
from typing import Any, Mapping

from ._exchange import read_object, write_object
from .tokens import _normalize_tokens, glass_token_pack

_HEX = re.compile(r"#[0-9a-fA-F]{6}")


def _logo_color(file: Path) -> str:
    if not file.is_file():
        raise ValueError("Expected a six-digit color or local PNG file.")
    try:
        from PIL import Image
    except ImportError as exc:
        raise ImportError('Install "shinyglass[logo]" to extract a PNG accent.') from exc

    with Image.open(file, formats=("PNG",)) as image:
        if image.width * image.height > 8_000_000:
            raise ValueError("Use a logo up to eight megapixels.")
        rgba = image.convert("RGBA")
    # Use the same column order, alpha threshold and sampling stride as R.
    visible = sum(rgba.getchannel("A").histogram()[128:])
    if not visible:
        raise ValueError("No visible logo pixels.")
    stride = math.ceil(visible / 50_000)
    pixels = rgba.load()
    buckets = {}
    index = 0
    for x in range(rgba.width):
        for y in range(rgba.height):
            r, g, b, alpha = pixels[x, y]
            if alpha < 128:
                continue
            index += 1
            if (index - 1) % stride:
                continue
            key = (r // 17, g // 17, b // 17)
            group = buckets.setdefault(key, [0, 0, 0, 0, 0.0])
            group[0] += r
            group[1] += g
            group[2] += b
            group[3] += 1
            group[4] += 0.025 + ((max(r, g, b) - min(r, g, b)) / 255) ** 2
    best = max(sorted(buckets), key=lambda key: buckets[key][4])
    total = buckets[best]
    return _hex(int(value / total[3] + 0.5) for value in total[:3])


def _rgb(color):
    return tuple(bytes.fromhex(color[1:]))


def _hex(values):
    return "#" + bytes(values).hex().upper()


def _ramp(start, end, steps):
    pairs = list(zip(_rgb(start), _rgb(end)))
    for i in range(steps + 1):
        yield _hex((a * (steps - i) + b * i + steps // 2) // steps for a, b in pairs)


def _luminance(color):
    def linear(channel):
        x = channel / 255
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    r, g, b = map(linear, _rgb(color))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _ink(color):
    y = _luminance(color) + 0.05
    return "#000000" if y / 0.05 >= 1.05 / y else "#FFFFFF"


def glass_brand(
    source: str | Path, background: str = "#FFFFFF", ratio: float = 4.5
) -> dict[str, Any]:
    """Derive a six-step tint scale and text color for one solid background.

    Accept a six-digit hex accent or the path to a local PNG. Only PNG input
    needs the optional Pillow extra. Check actual rendered contrast separately.
    """
    if not isinstance(source, (str, Path)):
        raise ValueError("Expected a color or PNG path.")
    if not isinstance(background, str) or not _HEX.fullmatch(background):
        raise ValueError("Use a hex background.")
    if type(ratio) not in (float, int) or not 1 <= ratio <= 21:
        raise ValueError("Use a ratio between 1 and 21.")
    primary = str(source).upper() if _HEX.fullmatch(str(source)) else _logo_color(Path(source))
    paper = _luminance(background) + 0.05
    for text in _ramp(primary, _ink(background), 255):
        lum = _luminance(text) + 0.05
        score = max(lum, paper) / min(lum, paper)
        if score >= ratio:
            return {
                "primary": primary, "on_primary": _ink(primary), "text": text,
                "background": background, "ratio": score,
                "tints": list(_ramp(background, text, 5)),
            }
    raise ValueError("The requested contrast is impossible on this background.")


def _type(value: str) -> str:
    if re.match(r"^(#|rgba?\(|hsla?\()", value):
        return "color"
    if re.fullmatch(r"[0-9.]+(px|rem|em)", value):
        return "dimension"
    return "other"


def glass_export_tokens(
    tokens: Mapping[str, Any] | None = None, file: str | Path | None = None,
    format: str = "css",
) -> str:
    """Write CSS values or flat Tokens Studio JSON for Figma."""
    if format not in ("css", "figma"):
        raise ValueError("Choose css or figma.")
    data = glass_token_pack() if tokens is None else _normalize_tokens(tokens)
    if format == "figma":
        data = {key: {"value": val, "type": _type(val)} for key, val in data.items()}
    return write_object(data, file)


def glass_import_tokens(
    text: str | None = None, file: str | Path | None = None
) -> dict[str, str]:
    """Read a CSS or Tokens Studio object of plain, URL-free custom properties."""
    data = read_object(text, file, 1_000_000)
    out = {}
    for key, value in data.items():
        if not re.fullmatch(r"--[A-Za-z_][A-Za-z0-9_-]*", key):
            raise ValueError("Invalid CSS variable name.")
        if isinstance(value, dict):
            value = value.get("value")
        if (
            not isinstance(value, str) or not value.strip()
            or not re.fullmatch(r"[a-zA-Z0-9 ,./%#()*+_-]+", value)
            or re.search(r"(url|image|image-set|expression)\s*\(|/\*", value, re.I)
        ):
            raise ValueError("Expected one plain CSS value per property.")
        out[key] = value
    return _normalize_tokens(out)
