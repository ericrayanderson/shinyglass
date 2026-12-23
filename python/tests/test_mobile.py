import pytest
from shinyglass import glass_mobile


def test_mobile():
    assert 'data-haptics="false"' in str(glass_mobile("Count"))
    assert 'data-swipe="true"' in str(glass_mobile(swipe=True))
    with pytest.raises(ValueError):
        glass_mobile(sidebar="remove")
