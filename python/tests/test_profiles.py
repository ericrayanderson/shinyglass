import json

import pytest
from shiny import ui
from shinyglass import (
    glass, glass_export_profile, glass_import_profile, glass_profile, glass_profiles
)


def test_profiles_travel_between_apps(tmp_path):
    path = tmp_path / "settings.json"
    for name in glass_profiles():
        look = glass_profile(name)
        assert glass_import_profile(glass_export_profile(look, file=path)) == look
        assert glass_import_profile(file=path) == look
        assert glass(ui.page_fluid("Test"), config=look) is not None
    assert glass_profile("forest", primary="#ff0066")["primary"] == "#ff0066"
    assert glass_profile("forest")["primary"] == "#006747"
    assert "primary" not in glass_profile()
    with pytest.raises(ValueError):
        glass_profile("unknown")
    with pytest.raises(ValueError):
        glass_import_profile("{}", file=path)
    with pytest.raises(ValueError):
        glass_import_profile('{"version":1,"settings":{"motion":true,"motion":false}}')
    with pytest.raises(ValueError):
        glass_import_profile('{"version":true,"settings":{"motion":false}}')
    with pytest.raises(ValueError):
        glass_import_profile(" " * 16385)


@pytest.mark.parametrize("settings", [
    {}, [], {"version": 5}, {"primary": "red"}, {"density": "tiny"}, {"motion": 0},
    {"style": None}, {"intensity": [0.5]}, {"intensity": True}, {"persist": True},
    {"wallpaper": "photo.png"}, {"tokens": {"x": "y"}}, {"intensity": float("nan")},
])
def test_only_portable_appearance_settings(settings):
    with pytest.raises(ValueError):
        glass_import_profile(json.dumps({"version": 1, "settings": settings}))
    with pytest.raises(ValueError):
        glass_export_profile(settings)
