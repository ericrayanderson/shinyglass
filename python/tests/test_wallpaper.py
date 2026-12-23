import random

import pytest

from shinyglass import GLASS_SCENES, glass_scenes, glass_theme, glass_wallpaper


def test_mesh_matches_r_without_affecting_random_stream():
    state = random.getstate()
    mesh = glass_wallpaper(seed=17)
    assert random.getstate() == state
    assert mesh.tokens["--glass-mesh-at-1"] == "18% 5%"
    assert mesh.tokens["--glass-mesh-at-3"] == "50% 92%"
    assert mesh != glass_wallpaper(seed=18)
    theme = glass_theme(wallpaper=mesh, tokens={"mesh-color-1": "#123456"})
    head = "".join(str(d.head) for d in theme._html_dependencies())
    assert "var scene='procedural'" in head
    assert "--glass-mesh-at-1:18% 5%" in head
    assert "--glass-mesh-color-1:#123456" in head
    assert tuple(glass_scenes()) == GLASS_SCENES


def test_photo_options():
    wall = glass_wallpaper("./lake.jpg", blur=20, brightness=0.8)
    assert wall.tokens["--glass-wallpaper-blur"] == "20px"
    assert wall.tokens["--glass-wallpaper-brightness"] == "0.8"
    assert glass_wallpaper('url("./lake.jpg")').image == "./lake.jpg"
    assert glass_theme(wallpaper=wall)._wallpaper == "./lake.jpg"
    for img in ("plain.jpg", "//example.org/x", "javascript:void(0)",
                './file"quote', "./a\nx", "https://e.com/</script>"):
        with pytest.raises(ValueError):
            glass_theme(wallpaper=img)
    for opts in ({"seed": 1.1}, {"colors": ["bad"]}, {"blur": -1}, {"brightness": 1.8}):
        with pytest.raises(ValueError):
            glass_wallpaper(**opts)
