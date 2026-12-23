import pytest

from shinyglass import glass_lens


def test_lens():
    assert 'data-sg-lens="thin"' in str(glass_lens("Example", profile="thin"))
    assert 'data-sg-image="webgl"' in str(glass_lens(image="studio.png", renderer="webgl"))
    with pytest.raises(ValueError):
        glass_lens(renderer="webgl")
    with pytest.raises(ValueError):
        glass_lens(image="  ")
