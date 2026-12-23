import json
import runpy

import pytest
from shiny import App

from shinyglass import glass_install_files, glass_mobile, glass_project


@pytest.mark.parametrize("template", ["starter", "mobile", "dashboard", "desktop"])
def test_project(tmp_path, template):
    folder = glass_project(tmp_path / template, template)
    app = folder / "app.py"
    assert isinstance(runpy.run_path(str(app))["app"], App)
    if template == "mobile":
        assert (folder / "www" / "coast.svg").is_file()
    app.write_text("user code", encoding="utf-8")
    with pytest.raises(FileExistsError):
        glass_project(folder, template)
    assert app.read_text(encoding="utf-8") == "user code"


def test_no_template_file_overwrite(tmp_path):
    with pytest.raises(ValueError):
        glass_project(tmp_path, "../other")
    with pytest.raises(ValueError):
        glass_project("  ")
    folder = tmp_path / "www"
    folder.mkdir()
    existing = folder / "coast.svg"
    existing.write_bytes(b"data")
    with pytest.raises(FileExistsError):
        glass_project(tmp_path, "mobile")
    assert not (tmp_path / "app.py").exists()
    assert list(folder.iterdir()) == [existing]
    assert existing.read_bytes() == b"data"


def test_install_files(tmp_path):
    with pytest.raises(ValueError):
        glass_mobile(installable=1)
    with pytest.raises(ValueError):
        glass_install_files(tmp_path, " ")
    with pytest.raises(ValueError):
        glass_install_files(tmp_path, short_name=" ")
    name = 'Q4 "Revenue" & costs'
    files = glass_install_files(tmp_path, name, "Q4")
    manifest = json.loads((tmp_path / "sg-manifest.webmanifest").read_text(encoding="utf-8"))
    assert (manifest["name"], manifest["short_name"], manifest["scope"]) == (name, "Q4", "./")
    assert all((tmp_path / icon["src"]).is_file() for icon in manifest["icons"])
    files[0].unlink()
    with pytest.raises(FileExistsError):
        glass_install_files(tmp_path)
    assert not files[0].exists()
