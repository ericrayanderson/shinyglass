"""Publish unmodified starter captures and downloadable, tested launcher pairs.

Run with --captures <Playwright output> after the three-engine starter tests.
Use --check to verify the catalog against both sets of package sources without
installing Shiny, a browser, or ImageMagick.
"""
import argparse
import csv
import json
import re
import shutil
import struct
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "pkgdown" / "assets" / "gallery"
SOURCES = {
    "r": ("inst/starters", "R", "shinyglass::glass_app(ui, server)", "shinyApp(ui, server)"),
    "python": ("python/src/shinyglass/starters", "py", "from shinyglass import glass_app as App", "from shiny import App"),
}
SIZES = {1280: 900, 390: 844}


def catalog():
    with (ROOT / "inst/starters/catalog.csv").open(encoding="utf-8") as data:
        entries = list(csv.DictReader(data))
    for item in entries:
        name = item["name"]
        if not re.fullmatch("[a-z][a-z-]+", name):
            raise ValueError(f"Invalid starter name {name}")
        for language, (path, ext, launcher, plain) in SOURCES.items():
            code = (ROOT / path / f"{name}.{ext}").read_text(encoding="utf-8")
            if code.splitlines().count(launcher) != 1 or plain in code.splitlines():
                raise ValueError(f"Cannot isolate the launcher in {name}.{ext}")
            item[language] = code
    launchers = {key: {"glass": glass, "plain": plain}
                 for key, (_, _, glass, plain) in SOURCES.items()}
    return {"launchers": launchers, "apps": entries}


def images(entries):
    for app in entries:
        name = app["name"]
        for language in SOURCES:
            for width, height in SIZES.items():
                for mode in ("plain", "light", "dark"):
                    variant = "plain" if mode == "plain" else "glass"
                    scheme = "light" if mode == "plain" else mode
                    path = f"starters-{language}-starter-{name}-chromium/{variant}-{width}-{scheme}.png"
                    file = OUT / language / f"{name}-{width}-{mode}.webp"
                    yield Path(path), file, (width, height)


def webp_size(file):
    # The lossless VP8L header encodes width and height in a pair of 14-bit fields.
    with file.open("rb") as f:
        header = f.read(25)
    if header[8:16] != b"WEBPVP8L" or header[20:21] != b"\x2f":
        raise ValueError(f"Expected a lossless capture in {file}")
    packed = int.from_bytes(header[21:25], "little")
    return (packed & 16383) + 1, ((packed >> 14) & 16383) + 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--captures", type=Path, help="directory of successful starter tests")
    options.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = catalog()
    content = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    index = OUT / "starters.json"
    paths = list(images(data["apps"]))
    if args.captures:
        tool = shutil.which("magick") or shutil.which("convert")
        if not tool:
            raise SystemExit("Install ImageMagick to encode WebP files.")
        for src, _, size in paths:
            source = args.captures / src
            with source.open("rb") as stream:
                dimensions = struct.unpack(">II", stream.read(24)[16:])
            if dimensions != size or list(source.parent.glob("*-failure.png")):
                raise SystemExit(f"Failed or incomplete test in {source.parent}")

        def encode(entry):
            src, file, _ = entry
            file.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run([tool, str(args.captures / src), "-strip", "-define",
                            "webp:lossless=true", str(file)], check=True)

        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(encode, paths))
        # The README and the gallery show the same unretouched app.
        for view in ["plain-390-light", "glass-390-light", "glass-390-dark"]:
            source = args.captures / "starters-r-starter-maps-chromium" / (view + ".png")
            shutil.copyfile(source, ROOT / "man/figures" / ("guide-" + view + ".png"))
    for filename in ["OFL.txt", "InterVariable-latin.woff2", "shinyglass-inter.css"]:
        source = ROOT / "inst/fonts/inter" / filename
        font = OUT.parent / "fonts" / filename
        if args.check:
            if font.read_bytes() != source.read_bytes():
                raise SystemExit(f"Run python tools/gallery.py to update {font}")
        else:
            font.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, font)
    if args.check:
        if not index.is_file() or index.read_text(encoding="utf-8") != content:
            raise SystemExit("Run python tools/gallery.py after changing the starters.")
    else:
        index.parent.mkdir(parents=True, exist_ok=True)
        index.write_text(content, encoding="utf-8")
    if args.check or args.captures:
        for _, file, size in paths:
            if webp_size(file) != size:
                raise SystemExit(f"Incorrect viewport size in {file}")
        print(f"Verified {len(paths)} lossless captures for {len(data['apps'])} pairs.")


if __name__ == "__main__":
    main()
