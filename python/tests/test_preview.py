from pathlib import Path
import sys

import pytest
import shiny
import shinyglass


def test_in_memory_preview(tmp_path, monkeypatch):
    script = tmp_path / "app.py"
    code = """from shiny import ui, App
from pathlib import Path
from dataclasses import dataclass
@dataclass
class Stop:
    label: str
assert Path(__file__).name == 'app.py'
text = Stop(Path('station.txt').read_text())
app = App(ui.page_fluid(text.label), None, static_assets=Path(__file__).parent / 'www')
"""
    (tmp_path / "www").mkdir()
    (tmp_path / "station.txt").write_text("Lookout")
    script.write_text(code)
    initial = list(tmp_path.iterdir())
    original = Path.cwd()
    search = list(sys.path)
    calls = []

    def runner(app, **kwargs):
        assert Path.cwd() == tmp_path
        assert isinstance(app, shiny.App)
        calls.append(kwargs)
        assert kwargs["port"] == 7404
        raise RuntimeError("app stopped")

    monkeypatch.setattr(shiny, "run_app", runner)
    with pytest.raises(RuntimeError, match="app stopped"):
        shinyglass.glass_preview(tmp_path, port=7404)
    assert calls == [{"port": 7404}]
    assert Path.cwd() == original
    assert sys.path == search
    assert not any(name.startswith("_shinyglass_preview_") for name in sys.modules)
    assert list(tmp_path.iterdir()) == initial
    assert script.read_text() == code


def test_rejects_other_entry_points_without_execution(tmp_path):
    script = tmp_path / "app.py"
    for line in ("app = other.App(ui, server)", "other = App(ui, server)",
                 "app = App(ui, server)\nother = App(ui, server)"):
        script.write_text('from shiny import App\nraise RuntimeError("never")\n' + line)
        with pytest.raises(ValueError, match="direct|Multiple"):
            shinyglass.glass_preview(script)
    script.write_text('from shiny import App\nraise RuntimeError("startup")\napp = App(ui, server)')
    for option in ({"reload": True}, {"workers": 2}, {"factory": True}):
        with pytest.raises(ValueError, match="process"):
            shinyglass.glass_preview(script, **option)
    original = Path.cwd()
    with pytest.raises(RuntimeError, match="startup"):
        shinyglass.glass_preview(script)
    assert Path.cwd() == original


def test_folder_defaults_and_repeated_previews(tmp_path, monkeypatch):
    monkeypatch.setattr(shiny, "run_app", lambda app: None)
    for place in ("Pier", "Market"):
        folder = tmp_path / place
        folder.mkdir()
        monkeypatch.chdir(folder)
        Path("sg_local_stop.py").write_text(f"name = '{place}'")
        Path("app.py").write_text(
            "from shiny import App, ui\nfrom sg_local_stop import name\n"
            f"assert name == '{place}'\napp = App(ui.page_fluid(name), None)"
        )
        assert shinyglass.glass_migrate()[0]["line"] == 4
        assert shinyglass.glass_audit()[0]["check"] == "launcher"
        shinyglass.glass_preview()
        assert "sg_local_stop" not in sys.modules
        assert not Path("__pycache__").exists()
