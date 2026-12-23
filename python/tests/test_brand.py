import json

import pytest

from shinyglass import glass_brand, glass_export_tokens, glass_import_tokens, glass_token_pack


def test_brand_matches_reference_and_does_not_mutate_source():
    brand = glass_brand("#ff9500")
    assert brand["primary"] == "#FF9500"
    assert brand["on_primary"] == "#000000"
    assert brand["text"] == "#AD6500"
    assert brand["ratio"] >= 4.5
    assert len(brand["tints"]) == 6
    assert brand["tints"][0] == "#FFFFFF"
    assert brand["tints"][-1] == brand["text"]
    assert glass_brand("#006747")["text"] == "#006747"
    assert glass_brand("#000000", "#000000", 21)["text"] == "#FFFFFF"
    with pytest.raises(ValueError, match="impossible"):
        glass_brand("#eeeeee", "#777777", 21)
    for ratio in (0, 22, float("nan"), True):
        with pytest.raises(ValueError):
            glass_brand("#eeeeee", ratio=ratio)


def test_logo_ignores_transparent_pixels_and_neutral_background(tmp_path):
    Image = pytest.importorskip("PIL.Image")
    file = tmp_path / "icon.png"
    with Image.new("RGBA", (12, 12), (200, 0, 0, 0)) as icon:
        icon.save(file)
        with pytest.raises(ValueError, match="visible"):
            glass_brand(file)
        icon.paste((255, 255, 255, 255), (0, 0, 6, 12))
        icon.paste((0, 103, 71, 255), (0, 0, 3, 12))
        icon.save(file)
    assert glass_brand(file) == glass_brand("#006747")


def test_pack_defaults_and_round_trip(tmp_path):
    file = tmp_path / "look.json"
    for mode in ("light", "dark"):
        pack = glass_token_pack(mode)
        for kind in ("css", "figma"):
            data = glass_export_tokens(pack, file=file, format=kind)
            assert glass_import_tokens(data) == pack == glass_import_tokens(file=file)
        pack.clear()
        assert glass_token_pack(mode)
    assert glass_token_pack("dark")["--glass-highlight"] == "rgba(255, 255, 255, 0.22)"
    studio = json.loads(glass_export_tokens({"primary": "#006747", "blur": "36px"}, format="figma"))
    assert studio["--glass-primary"]["type"] == "color"
    assert studio["--glass-blur"]["type"] == "dimension"
    assert glass_import_tokens(glass_export_tokens({})) == {}


@pytest.mark.parametrize("bad", [
    '{"x":"red"}', '{"--x":"url(abc)"}', '{"--x":"image-set(abc)"}',
    '{"--x":"rgba(0,0,0,0);color:red"}', '{"--x":"/*x*/"}', '{"--x":"   "}',
    '{"--x":"blue","--x":"red"}', '{"--x":{"value":"red","value":"blue"}}',
    '{"--x":[2]}', '{"--x":"</style>"}', '{"--x":{"type":"color"}}',
])
def test_import_rejects_unsafe_or_ambiguous_values(bad):
    with pytest.raises(ValueError):
        glass_import_tokens(bad)
