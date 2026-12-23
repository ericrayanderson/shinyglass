import pytest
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


def test_host_theme():
    host = ui.Theme("darkly")
    for page in (glass(ui.page_fluid(theme=host)), ui.page_fluid(theme=glass(host))):
        deps = dependencies(page)
        assert "shiny-theme-darkly" in deps and "shinyglass-overlay" in deps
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
