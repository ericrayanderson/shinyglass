"""Compile the legacy bridge without compiling or loading another Bootstrap."""

from argparse import ArgumentParser
from pathlib import Path
import sass

from frontend import srgb_table

ROOT = Path(__file__).resolve().parents[1]
STYLES = ROOT / "frontend/styles"
OUTPUT = ROOT / "inst/css-overlay/overlay.css"


def compile_overlay():
    # Modules using Bootstrap 5's variables or grid contracts stay out.
    layers = [
        "00-colors", "20-morph", "25-design", "26-components", "27-analytics", "29-mobile",
        "30-surfaces", "31-appearance", "32-materials", "32-native-navbar", "33-native-actions", "33-native-controls", "34-keyboard", "35-appearance-change", "36-panels", "37-export", "38-preferences", "39-host-widgets",
    ]
    files = [STYLES / (layer + ".scss") for layer in layers]
    files.extend(sorted((ROOT / "frontend/legacy").glob("*.scss")))
    # Use the same photo and scene rules. The second part of this module
    # implements Bootstrap 5 input classes, which are owned by the host.
    scenes = (STYLES / "17-scenes.scss").read_text().split(".glass-accent-input {", 1)[0]
    source = scenes + "\n" + "\n".join(f.read_text(encoding="utf-8") for f in files)
    source = source.replace("/* SG_SRGB_TABLE */", srgb_table())
    return sass.compile(string=source, output_style="compressed", precision=8)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    css = compile_overlay()
    if check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != css:
            raise SystemExit("Stale overlay. Run python tools/overlay.py.")
    else:
        OUTPUT.write_text(css, encoding="utf-8")
