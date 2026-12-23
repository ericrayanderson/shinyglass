import pytest
from shinyglass import glass_icon_names, glass_icon


def test_draw_each_icon():
    assert len(glass_icon_names()) == 32
    for name in glass_icon_names():
        markup = str(glass_icon(name))
        assert 'stroke-linecap="round"' in markup
        assert 'aria-hidden="true"' in markup
    assert 'aria-label="Overview"' in str(glass_icon("chart", label="Overview"))
    with pytest.raises(ValueError):
        glass_icon("unknown")
