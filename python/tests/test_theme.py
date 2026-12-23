"""Unit tests for shinyglass Python package."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

from shinyglass import glass_theme
from shinyglass._assets import (
    asset_source,
    has_vendored_static,
    js_dir,
    package_root,
    precompiled_theme_css,
    scss_path,
    static_dir,
)


def test_assets_resolve():
    assert js_dir().joinpath("shiny-glass.js").is_file()
    assert scss_path().is_file()
    # Vendored static preferred when present
    if has_vendored_static():
        assert asset_source() == "vendored"
        assert static_dir().is_dir()
        assert precompiled_theme_css("light").is_file()
    else:
        assert package_root() is not None


def test_glass_theme_defaults_use_precompiled_when_available():
    theme = glass_theme()
    assert theme.name == "shinyglass-auto"
    css = theme.to_css()
    assert isinstance(css, str)
    assert len(css) > 10_000
    if has_vendored_static():
        assert theme._precompiled_css is not None
        assert Path(theme._precompiled_css).is_file()


def test_compiled_or_precompiled_css_has_sidebar_hooks():
    css = glass_theme(preset="light").to_css()
    assert "bslib-sidebar-layout" in css
    assert re.search(r"position:\s*absolute", css)
    assert "main-sidebar" in css


def test_modes_share_the_same_css_and_have_different_boot_state():
    light = glass_theme(preset="light")
    dark = glass_theme(preset="dark")
    assert light.to_css() == dark.to_css()
    for mode, theme in (("dark", dark), ("light", light), ("auto", glass_theme())):
        head = str(next(d for d in theme._html_dependencies() if d.name == "shinyglass-preset").head)
        assert f"var p='{mode}'" in head
        assert "glassDesign='adaptive'" in head
        assert "plotSurface='opaque'" in head
        assert any(d.name == "shinyglass-mobile" for d in theme._html_dependencies())


def test_custom_sass_retains_only_user_token_overrides():
    pytest.importorskip("sass")
    theme = glass_theme(primary="#47664F", tokens={"blur": "9px"})
    assert theme._glass_tokens == {"--glass-blur": "9px"}
    assert "#47664f" in theme.to_css().lower()


def test_html_deps_include_js():
    theme = glass_theme()
    deps = theme._html_dependencies()
    names = [d.name for d in deps]
    assert "shinyglass" in names
    assert "shinyglass-preset" in names
    if has_vendored_static():
        assert any(n.startswith("shinyglass-theme-") for n in names)


def test_invalid_preset():
    with pytest.raises(ValueError):
        glass_theme(preset="neon")  # type: ignore[arg-type]


def test_plot_surface_marked_in_head():
    theme = glass_theme(plot_surface="opaque")
    preset = next(d for d in theme._html_dependencies() if d.name == "shinyglass-preset")
    markup = str(preset.head or "")
    assert "plotSurface='opaque'" in markup
    assert "glassPlotSurface=plotSurface" in markup
    with pytest.raises(ValueError, match="plot_surface"):
        glass_theme(plot_surface="frosted")


def test_intensity_scene_flatten_in_head():
    theme = glass_theme(
        intensity=0.2,
        scene="aurora",
        flatten=True,
        persist=True,
        plot_surface="opaque",
    )
    preset = next(d for d in theme._html_dependencies() if d.name == "shinyglass-preset")
    markup = str(preset.head or "")
    assert "intensity=0.2000" in markup
    assert "scene='aurora'" in markup
    assert "flatten=true" in markup
    assert "persist=true" in markup
    assert "glass_flatten" in markup
    with pytest.raises(ValueError, match="scene"):
        glass_theme(scene="neon")
    with pytest.raises(ValueError, match="intensity"):
        glass_theme(intensity=1.5)


def test_vendored_scss_has_ios27_nudge_and_plot_panel():
    scss = scss_path().read_text(encoding="utf-8")
    assert "--glass-border: rgba(255, 255, 255, 0.85)" in scss
    assert "--glass-border: rgba(255, 255, 255, 0.55)" in scss
    assert "--glass-specular: rgba(255, 255, 255, 0.69)" in scss
    assert 'data-glass-reduced-transparency="reduce"' in scss
    assert 'data-glass-contrast="more"' in scss
    assert 'data-glass-forced-colors="active"' in scss
    assert "data-glass-plot-surface" in scss
    assert "glass-plot-surface-opaque" in scss
    assert "data-glass-scene=\"aurora\"" in scss
    assert "data-glass-flatten" in scss
    assert "max-width: 480px" in scss
    js = js_dir().joinpath("shiny-glass.js").read_text(encoding="utf-8")
    assert "setPlotSurface" in js
    assert "setFlatten" in js
    assert "setScene" in js
    assert "borderA: 0.42" in js
    assert "DEFAULT_INTENSITY = 0.5" in js
    assert "CLEAR_MATERIAL_INTENSITY = 0.12" in js


def test_update_glass_theme_payload():
    from shinyglass import update_glass_theme

    sent: list[tuple[str, object]] = []

    class _Session:
        def send_custom_message(self, type: str, message: object) -> None:
            sent.append((type, message))

    update_glass_theme(
        _Session(),
        intensity=0.8,
        plot_surface="opaque",
        scene="harbor",
        flatten=True,
    )
    assert sent[0][0] == "shinyglass"
    assert sent[0][1]["intensity"] == 0.8
    assert sent[0][1]["plot_surface"] == "opaque"
    assert sent[0][1]["scene"] == "harbor"
    assert sent[0][1]["flatten"] is True


def test_ios27_motion_defaults_and_opt_in_sidebar():
    theme = glass_theme()
    preset = next(d for d in theme._html_dependencies() if d.name == "shinyglass-preset")
    markup = str(preset.head or "")
    assert "glassRefraction='true'" in markup
    assert "glassMorph='true'" in markup
    assert "glassPress='true'" in markup
    assert "glassScrollEdge='true'" in markup
    assert "glassMinimizeTabs='true'" in markup
    assert "glassIconStyle='clear'" in markup
    assert "glassFloatingSidebar='false'" in markup
    names = [d.name for d in theme._html_dependencies()]
    assert "shinyglass-ios27" in names
    with pytest.raises(ValueError, match="icon_style"):
        glass_theme(icon_style="neon")
    off = glass_theme(refraction=False, icon_style="color", floating_sidebar=True)
    off_head = str(
        next(d for d in off._html_dependencies() if d.name == "shinyglass-preset").head or ""
    )
    assert "glassRefraction='false'" in off_head
    assert "glassIconStyle='color'" in off_head
    assert "glassFloatingSidebar='true'" in off_head


def test_default_intensity_is_midpoint_and_clear_material_is_deprecated():
    theme = glass_theme()
    preset = next(d for d in theme._html_dependencies() if d.name == "shinyglass-preset")
    markup = str(preset.head or "")
    assert "intensity=0.5000" in markup
    assert "prefers-reduced-transparency" in markup
    with pytest.warns(DeprecationWarning, match="0.12"):
        clear = glass_theme(material="clear")
    clear_head = str(
        next(d for d in clear._html_dependencies() if d.name == "shinyglass-preset").head
        or ""
    )
    assert "intensity=0.1200" in clear_head
    with pytest.warns(DeprecationWarning):
        kept = glass_theme(material="clear", intensity=0.8)
    kept_head = str(
        next(d for d in kept._html_dependencies() if d.name == "shinyglass-preset").head
        or ""
    )
    assert "intensity=0.8000" in kept_head


def test_auto_preset_uses_light_pack_and_marks_mode():
    theme = glass_theme(preset="auto")
    assert theme._glass_preset == "auto"
    head = theme._html_dependencies()
    preset = next(d for d in head if d.name == "shinyglass-preset")
    markup = str(preset.head or "")
    assert "var p=" in markup
    assert "auto" in markup


def test_custom_hex_primary_also_works_without_libsass():
    libsass = True
    try:
        import sass  # noqa: F401
    except ImportError:
        libsass = False

    if libsass:
        theme = glass_theme(primary="#FF0000")
        assert theme._precompiled_css is None
        css = theme.to_css()
        assert len(css) > 1000
    else:
        theme = glass_theme(primary="#FF0000")
        assert theme._precompiled_css is not None
        assert theme._primary == "#FF0000"
        with pytest.raises(ImportError, match="libsass"):
            glass_theme(blur=22)


def test_adaptive_appearance():
    import pytest
    from shinyglass import glass_theme
    deps = glass_theme(design="adaptive", controls=True)._html_dependencies()
    head = str(next(d for d in deps if d.name == "shinyglass-preset").head)
    assert "glassDesign='adaptive'" in head
    assert "glassControls='true'" in head
    assert "opaque" in head
    for opt in ("design", "density", "performance"):
        with pytest.raises(ValueError):
            glass_theme(**{opt: "invalid"})
