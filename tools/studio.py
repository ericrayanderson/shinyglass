"""Stage the actual theme engine and design data for the browser designer.

The production site reuses the jQuery dependency provided by pkgdown. Local
Playwright checks use the jQuery distribution already installed via npm ci.
"""
import argparse
import ast
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / "python/src/shinyglass"


def design_kit(out):
    """Ship the checked, client-only Figma script without npm or a plugin ID."""
    source = ROOT / "figma"
    build = source / "dist"
    if not (build / "code.js").is_file():
        raise SystemExit("Run npm ci --prefix figma and npm test --prefix figma before staging.")
    paths = [source / "README.md", source / "LICENSE", build / "code.js"]
    for mode in ("light", "dark"):
        screen = build / f"field-guide-{mode}.svg"
        shutil.copyfile(screen, out / screen.name)
        paths.extend([screen, build / f"tokens-{mode}.json"])
    with zipfile.ZipFile(out / "shinyglass-figma.zip", "w") as archive:
        for path in paths:
            # The files use a fixed timestamp and permissions on every host.
            entry = zipfile.ZipInfo(path.name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)


def stage(site):
    out = site / "designer" / "engine"
    out.mkdir(exist_ok=True, parents=True)
    design_kit(out)
    shutil.copyfile(ROOT / "inst/icons/outline.json", out / "outline.json")
    for asset in ("shiny-glass.js", "glass-mobile.js", "glass-ios27.js", "glass-appearance.js",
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
