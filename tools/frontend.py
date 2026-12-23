"""Build distributable assets from ordered source modules. Standard library only."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend"
BUNDLES = {"styles": "inst/scss/glass.scss", "runtime": "inst/js/shiny-glass.js",
           "optics": "inst/js/glass-ios27.js",
           "lens": "inst/js/glass-lens.js", "mobile": "inst/js/glass-mobile.js"}


def srgb_table():
    """Linear sRGB values for LibSass, including builds without Bootstrap."""
    def linear(i):
        c = i / 255
        return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4

    values = [f"{linear(i):.10f}" for i in range(256)]
    return ",\n  ".join(", ".join(values[i:i + 8]) for i in range(0, 256, 8))


def generate():
    for folder, target in BUNDLES.items():
        files = sorted((SRC / folder).glob("*" + Path(target).suffix))
        if not files:
            raise ValueError(f"Missing {folder} sources")
        content = "".join(p.read_text() for p in files)
        if folder == "styles":
            content = content.replace("/* SG_SRGB_TABLE */", srgb_table())
        yield ROOT / target, content
    catalog = json.loads((SRC / "catalog.json").read_text())
    rows, scenes = catalog["_TOKEN_ROWS"], catalog["_SCENES"]
    if len({r[0] for r in rows}) != len(rows) or any(
            r[1] != "--glass-" + r[0] or len(r) != 4 for r in rows):
        raise ValueError("Duplicate or malformed token")
    r = ROOT / "R/glass-tokens.R"
    py = ROOT / "python/src/shinyglass/tokens.py"
    q = json.dumps
    args = ",\n".join("    c(" + ", ".join(map(q, row)) + ")" for row in rows)
    labels = ",\n".join(f"    {key} = {q(label)}" for key, label in scenes.items())
    source = re.sub(r"(?s)(glass_scenes <- function\(\) \{\n  c\(\n).*?(\n  \))",
                    lambda m: m[1] + labels + m[2], r.read_text(), count=1)
    yield r, re.sub(r"(?s)(glass_css_tokens <- function\(\) \{\n  rows <- list\(\n).*?(\n  \))",
                    lambda m: m[1] + args + m[2], source, count=1)
    tuples = "".join("    " + repr(tuple(row)) + ",\n" for row in rows)
    mapping = "".join(f"    {q(k)}: {q(v)},\n" for k, v in scenes.items())
    yield py, re.sub(r"(?s)(_TOKEN_ROWS: .*? = \(\n).*?(\)\n\n_SCENES: .*? = \{\n).*?(\n\})",
                     lambda m: m[1] + tuples + m[2] + mapping.rstrip() + m[3], py.read_text(), count=1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    stale = []
    for file, content in generate():
        if not file.exists() or file.read_text() != content:
            if check:
                stale.append(str(file.relative_to(ROOT)))
            else:
                file.write_text(content)
    if stale:
        raise SystemExit("Run python tools/frontend.py to regenerate " + ", ".join(stale))
