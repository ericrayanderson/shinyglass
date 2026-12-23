"""Stage the actual theme engine and design data for the browser designer.

The production site reuses the jQuery dependency provided by pkgdown. Local
Playwright checks use the jQuery distribution already installed via npm ci.
"""
import argparse
import ast
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / "python/src/shinyglass"


def stage(site):
    out = site / "designer" / "engine"
    out.mkdir(exist_ok=True, parents=True)
    for asset in ("shiny-glass.js", "glass-mobile.js", "glass-ios27.js",
                  "glass-diagnostics.js", "glass-diagnostics.css"):
        shutil.copyfile(ROOT / "inst/js/min" / asset, out / asset)
    jquery = next((site / "deps").glob("jquery-*/jquery-*.min.js"), None)
    if not jquery:
        jquery = ROOT / "inst/scripts/browser/node_modules/jquery/dist/jquery.min.js"
    shutil.copyfile(jquery, out / "jquery.min.js")
    # Includes Bootstrap, light and dark packs and the production Shiny rules.
    shutil.copyfile(PKG / "static/theme-light.css", out / "theme.css")
    for name in ("marsh", "canyon"):
        shutil.copyfile(ROOT / f"inst/projects/desktop/{name}.svg", out / f"{name}.svg")
    read = lambda path: json.loads((ROOT / path).read_text(encoding="utf-8"))
    catalog = read("frontend/catalog.json")
    profiles = read("inst/profiles.json")
    packs = ast.literal_eval((PKG / "_packs.py").read_text(encoding="utf-8").split("PACKS = ", 1)[1])
    options = {
        "profiles": profiles, "scenes": catalog["_SCENES"], "tokens": catalog["_TOKEN_ROWS"],
        "packs": packs, "properties": read("inst/protocol.json")["properties"],
    }
    target = out / "catalog.json"
    target.write_text(json.dumps(options, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Prepared the designer at {out.parent}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=ROOT / "pkgdown/assets")
    stage(parser.parse_args().site)
