from codecs import BOM_UTF8
import ast
import pytest
from shiny import ui
from shinyglass import glass_audit, glass_migrate


@pytest.mark.parametrize("imports,fn", [
    ("from shiny import App", "App"), ("import shiny", "shiny.App"),
    ("from shiny import App as Launcher", "Launcher"), ("import shiny as sh", "sh.App"),
])
def test_launcher_bom_newlines(tmp_path, imports, fn):
    path = tmp_path / "app.py"
    new = tmp_path / "out.py"
    code = imports + f'\r\nraise RuntimeError("never")\r\n水 = {fn}(ui, server) # App'
    path.write_bytes(BOM_UTF8 + code.encode())
    assert glass_audit(tmp_path)[0]["check"] == "launcher"
    changes = glass_migrate(path)
    assert changes == glass_migrate(tmp_path, new)
    expected = code.replace(f"水 = {fn}", "import shinyglass\r\n水 = shinyglass.glass_app")
    assert new.read_bytes() == BOM_UTF8 + expected.encode()
    ast.parse(new.read_bytes())
    with pytest.raises(FileExistsError):
        glass_migrate(path, path)
    assert path.read_bytes() == BOM_UTF8 + code.encode()


def test_audit_ui_and_source(tmp_path):
    def fail():
        raise AssertionError("forced")
    assert glass_audit(fail)[0]["check"] == "deferred"
    page = ui.page_fluid(ui.input_text("x", "Name"), ui.output_text("x"))
    assert "duplicate-id" in {n["check"] for n in glass_audit(page)}
    path = tmp_path / "app.py"
    path.write_text('ui.input_text(id="x", label=None)\nui.output_text("x")')
    assert {n["check"] for n in glass_audit(path)} == {"label", "duplicate-id", "page"}


def test_skips_ambiguous_imports(tmp_path):
    path = tmp_path / "app.py"
    for code in ("from other import App\napp = App(ui, server)",
                 "from shiny import App\nApp = Foo\napp = App(ui, server)",
                 "from shiny import App\nif x:\n    app = App(ui, server)",
                 "import shinyglass\napp = shinyglass.glass_app(ui, server)"):
        path.write_text(code)
        assert glass_migrate(path) == []
    path.write_text("import shiny\napp = shiny.App(ui, server)\nsecond = shiny.App(ui, server)")
    with pytest.raises(ValueError, match="Multiple"):
        glass_migrate(path)
