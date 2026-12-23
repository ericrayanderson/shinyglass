"""Generate standalone Shiny projects and optional installation assets."""

from __future__ import annotations

import json
from pathlib import Path

from ._assets import static_dir
from .demo import glass_demo


def glass_project(path: str | Path, template: str = "starter") -> Path:
    """Copy a new runnable app into a project folder without replacing files."""
    if template not in ("starter", "mobile", "dashboard", "desktop"):
        raise ValueError("Choose starter, mobile, dashboard or desktop.")
    if not str(path).strip():
        raise ValueError("Choose a project folder.")
    folder = Path(path)
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / "app.py"
    if dest.exists():
        raise FileExistsError("The project already contains app.py.")
    if template == "starter":
        glass_demo("weather", file=dest)
    else:
        source = Path(__file__).with_name("templates") / (template + ".py")
        if template in ("mobile", "desktop"):
            www = folder / "www"
            assets = [(f, www / f.name) for f in (source.parent / template).glob("*") if f.is_file()]
            if template == "desktop":
                assets.append((source.parent / "mobile" / "coast.svg", www / "coast.svg"))
            if any(target.exists() for _, target in assets):
                raise FileExistsError("The project already contains template assets.")
            www.mkdir(exist_ok=True)
            if template == "mobile":
                glass_install_files(www, "Day hikes")
            for asset, target in assets:
                with target.open("xb") as stream:
                    stream.write(asset.read_bytes())
        with dest.open("xb") as stream:
            stream.write(source.read_bytes())
    return folder


def glass_install_files(
    path: str | Path = "www", name: str = "Shiny app", short_name: str | None = None,
) -> list[Path]:
    """Prepare public icons, a manifest and a connection failure page.

    Serve this directory at the app root. Include glass_mobile(installable=True)
    on the page. Use HTTPS and a trailing slash. A live Shiny server is required.
    """
    if short_name is None:
        short_name = name
    if not all(isinstance(s, str) and s.strip() for s in (name, short_name)):
        raise ValueError("Use a non-empty app name.")
    if not str(path).strip():
        raise ValueError("Choose a project folder.")
    folder = Path(path)
    folder.mkdir(parents=True, exist_ok=True)
    root = static_dir() / "project-assets"
    sources = sorted(root.glob("sg-*"))
    targets = [folder / src.name for src in sources]
    if any(file.exists() for file in targets):
        raise FileExistsError("An install file already exists. No files were written.")
    for source, dest in zip(sources, targets):
        data = source.read_bytes()
        if source.name == "sg-manifest.webmanifest":
            manifest = json.loads(data)
            manifest.update(name=name, short_name=short_name)
            data = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        with dest.open("xb") as stream:
            stream.write(data)
    return targets
