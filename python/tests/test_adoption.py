import pytest
from htmltools import HTMLDependency, TagList
from shiny import App, ui

from shinyglass import glass, glass_app, glass_inspect, glass_theme


def dependencies(page):
    return {d.name: d for d in page.get_dependencies()}


@pytest.mark.parametrize(
    "host",
    [
        ui.page_fluid(ui.input_text("module_name", "Name")),
        ui.page_sidebar(ui.sidebar("Controls"), ui.input_text("module_name", "Name")),
        ui.page_navbar(ui.nav_panel("Home", ui.input_text("module_name", "Name")), title="App"),
    ],
)
def test_existing_pages(host):
    assert glass_inspect(host)["strategy"] == "theme"
    before = dependencies(host)
    page = glass(host)
    deps = dependencies(page)
    assert deps["bootstrap"].script == before["bootstrap"].script
    assert not deps["bootstrap"].stylesheet
    assert dependencies(host)["bootstrap"].stylesheet
    assert "shinyglass" not in dependencies(host)
    assert "shinyglass" in deps and "shinyglass-theme-auto" in deps
    assert 'id="module_name"' in str(page)
    assert "glassDesign='adaptive'" in str(deps["shinyglass-preset"].head)
    assert glass(page) is page


@pytest.mark.parametrize("host", [
    ui.tags.main(ui.input_text("name", "Name")),
    TagList(ui.tags.h1("Details"), ui.input_text("name", "Name")),
])
def test_custom_root_tags(host):
    assert glass_inspect(host)["strategy"] == "overlay"
    page = glass(host)
    deps = dependencies(page)
    assert "bootstrap" not in deps
    assert "shinyglass" in deps and "shinyglass-overlay" in deps
    assert 'id="name"' in str(page)
    assert "shinyglass" not in dependencies(host)
    assert glass(page) is page
    assert isinstance(glass_app(host, None), App)


def test_host_theme():
    # A host can ship its own stylesheet with no Sass compiler installed.
    class BrandedTheme(ui.Theme):
        def _html_dependencies(self):
            return [HTMLDependency("shiny-theme-brand", "1.0",
                                   head="<style>:root { --bs-primary: #006747 }</style>")]

    host = BrandedTheme()
    for page in (glass(ui.page_fluid(theme=host)), ui.page_fluid(theme=glass(host))):
        deps = dependencies(page)
        assert "shiny-theme-brand" in deps and "shinyglass-overlay" in deps
        assert not any(name.startswith("shinyglass-theme") for name in deps)
        assert "var prim=''" in str(deps["shinyglass-preset"].head)
    g = glass_theme()
    assert glass(g) is g
    with pytest.raises(ValueError, match="overlay"):
        glass(ui.page_fluid(theme=host), strategy="theme")
    with pytest.raises(ValueError, match="Shiny page"):
        glass(3)


def test_factory_and_application(tmp_path):
    requests = []

    def make(request):
        requests.append(request)
        return ui.page_fluid(ui.input_text("id", "Label"))

    wrapped = glass(make, config={"controls": False}, controls=True)
    assert not requests
    assert glass(wrapped) is wrapped
    deps = dependencies(wrapped("one"))
    assert requests == ["one"]
    assert "glassControls='true'" in str(deps["shinyglass-preset"].head)
    app = glass_app(make, None, static_assets=tmp_path, debug=True)
    assert isinstance(app, App)
    assert app._debug


def test_automatic_mobile():
    ui_page = ui.page_fluid()
    assert "shinyglass-mobile" in dependencies(glass(ui_page))
    assert "shinyglass-mobile" not in dependencies(glass(ui_page, mobile=False))
    assert "shinyglass-mobile" not in dependencies(glass(ui_page, design="classic"))
    with pytest.raises(TypeError, match="mobile"):
        glass(ui_page, mobile=12)


def test_composition_with_shiny_bootswatch():
    pytest.importorskip("sass", reason="Shiny requires its theme extra to compile Bootswatch")
    host = ui.Theme("darkly")
    for page in (glass(ui.page_fluid(theme=host)), ui.page_fluid(theme=glass(host))):
        assert "shiny-theme-darkly" in dependencies(page)


@pytest.mark.parametrize("preset", ("auto", "light", "dark"))
def test_static(preset):
    original = ui.page_fluid(ui.input_text("city", "City"))
    page = glass(original, strategy="static", preset=preset)
    assert not glass_inspect(original)["decorated"]
    assert glass_inspect(page)["decorated"]
    assert glass(page) is page
    deps = dependencies(page)
    assert "bootstrap" in deps
    assert [d for d in deps if d.startswith("shinyglass")] == ["shinyglass-static"]
    css = deps["shinyglass-static"]
    assert not css.script and not css.head
    files = ["glass.css"] + ([] if preset == "auto" else [preset + ".css"])
    assert [item["href"] for item in css.stylesheet] == files
    from pathlib import Path
    assert all((Path(css.source["subdir"]) / name).is_file() for name in files)
    with pytest.raises(ValueError, match="only preset"):
        glass(original, strategy="static", scene="mesh")
    with pytest.raises(ValueError, match="complete page"):
        glass(ui.Theme(), strategy="static")
