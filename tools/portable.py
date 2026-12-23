"""Build the portable styles from the same Sass recipes as the Shiny theme."""
import argparse
import gzip
from pathlib import Path

import sass

ROOT = Path(__file__).resolve().parents[1]


def build():
    source = ROOT / "frontend"
    shared = (source / "styles/30-surfaces.scss").read_text(encoding="utf-8")
    palettes = (source / "portable/palette.scss").read_text(encoding="utf-8")
    files = ["styles/25-design", "styles/26-components", "styles/27-analytics",
             "portable/glass"]
    surface = "\n".join((source / (s + ".scss")).read_text(encoding="utf-8") for s in files)
    for name in ("glass", "dark", "light"):
        body = surface if name == "glass" else (
            f"@media screen {{ :root:root:root {{ @include sg-static-{name}; "
            "@include sg-static-lens; } }"
        )
        css = sass.compile(string=shared + palettes + body, output_style="compressed", precision=8)
        yield ROOT / "inst/portable" / (name + ".css"), css
        yield ROOT / "web" / (name + ".css"), css
        if name == "glass":
            yield ROOT / "_extensions/shinyglass/glass.css", css
            yield ROOT / "inst/examples/shinylive-glass/www/glass.css", css


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    for path, css in build():
        if len(gzip.compress(css.encode())) > 8500:
            raise SystemExit(f"Portable stylesheet exceeds 8.5 kB gzip: {path}")
        if check:
            if not path.is_file() or path.read_text(encoding="utf-8") != css:
                raise SystemExit(f"Run python tools/portable.py to update {path}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(css, encoding="utf-8")
