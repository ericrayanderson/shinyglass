"""Installed examples and the plain source handed to the app author."""
import runpy

import pytest
from shiny import App

from shinyglass import glass_demo


def test_starters_are_standalone_and_paired(tmp_path):
    catalog = glass_demo()
    assert {row["name"] for row in catalog} >= {"health", "maps", "portfolio", "weather"}
    assert len({row["name"] for row in catalog}) == len(catalog)
    for item in catalog:
        name = item["name"]
        assert item["title"] and item["description"]
        themed = glass_demo(name, file=tmp_path / f"{name}.py")
        plain = glass_demo(name, plain=True, file=tmp_path / f"{name}-plain.py")
        original = plain.read_text(encoding="utf-8")
        assert "shinyglass" not in original
        assert original.replace("from shiny import App", "from shinyglass import glass_app as App") == (
            themed.read_text(encoding="utf-8")
        )
        assert isinstance(runpy.run_path(str(plain))["app"], App)
        assert isinstance(glass_demo(name), App)
    assert isinstance(glass_demo("health", plain=True), App)


def test_starters_never_open_existing_files(tmp_path):
    path = tmp_path / "app.py"
    path.write_text("raise AssertionError", encoding="utf-8")
    with pytest.raises(FileExistsError):
        glass_demo("maps", file=path)
    assert path.read_text(encoding="utf-8") == "raise AssertionError"
    for name in (str(path), "../health", "no-such-demo"):
        with pytest.raises(ValueError, match="starter name"):
            glass_demo(name)
    with pytest.raises(TypeError, match="plain"):
        glass_demo("health", plain="yes")
    with pytest.raises(ValueError, match="py file"):
        glass_demo("health", file=tmp_path / "demo.txt")
