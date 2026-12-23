import pytest
from shiny import ui

from shinyglass import glass, glass_diagnostics


def test_opt_in_diagnostics():
    original = glass(ui.page_fluid(ui.input_text("q", "Find")))
    assert "shinyglass-diagnostics" not in {dep.name for dep in original.render()["dependencies"]}
    result = ui.page_fluid(glass_diagnostics(), glass_diagnostics("Check <app>")).render()
    assert [dep.name for dep in result["dependencies"]].count("shinyglass-diagnostics") == 1
    assert 'aria-haspopup="dialog"' in result['html']
    assert "Check &lt;app&gt;" in result['html']
    for label in ["", "  ", None, True, 1]:
        with pytest.raises(ValueError, match="nonempty"):
            glass_diagnostics(label)
