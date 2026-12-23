import pytest
from shiny import ui

from shinyglass import glass_dashboard, glass_shortcut, glass_sparkline, glass_toolbar


def test_opt_in_layout():
    control = ui.input_action_button("find", "Find")
    ordinary = glass_toolbar(control, id="tools")
    assert 'id="tools"' in str(ordinary)
    assert "sg-layout" not in str(ordinary)
    bar = glass_toolbar(control, id="bar", customize=True, keys=["A & B"], persist=True)
    assert 'data-sg-key="A &amp; B"' in str(bar)
    assert 'data-sg-save="true"' in str(bar)
    assert 'data-sg-save' not in str(glass_dashboard("A", "B"))
    assert 'data-sg-chord="Mod+Shift+F"' in str(glass_shortcut(control, "Mod+Shift+F"))
    with pytest.raises(ValueError):
        glass_shortcut(control, "F")
    with pytest.raises(ValueError):
        glass_toolbar(control, persist=True)
    with pytest.raises(ValueError):
        glass_toolbar(control, customize="yes")


@pytest.mark.parametrize("kwargs", [
    {"columns": 1.5}, {"columns": 0}, {"id": "a b"}, {"persist": True},
    {"persist": True, "id": "a"}, {"keys": ["A", "A"]}, {"persist": 0},
])
def test_layout_options(kwargs):
    with pytest.raises(ValueError):
        glass_dashboard("A", "B", **kwargs)


@pytest.mark.parametrize("values, baseline", [
    ([4, 8], "30.00"), ([-4, 8], "20.67"), ([-8, -4], "2.00"), ([0, 0], "16.00"),
])
def test_sparkline_area(values, baseline):
    assert "<polygon" not in str(glass_sparkline(values))
    with pytest.raises(ValueError):
        glass_sparkline(values, area=1)
    chart = str(glass_sparkline(values, area=True))
    assert f'polygon points="2,{baseline} ' in chart
    assert f' 118,{baseline}"' in chart
