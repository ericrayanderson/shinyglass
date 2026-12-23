"""Python ``glass_theme()`` — mirrors the R API via shiny.ui.Theme."""

from __future__ import annotations

from inspect import iscoroutinefunction
import re
import warnings
from pathlib import Path
from typing import Any, Literal, Mapping

from htmltools import HTMLDependency, Tag, tags
from shiny.ui import Theme

from ._assets import (
    _package_static,
    has_vendored_static,
    js_dir,
    runtime_dir,
    package_root,
    precompiled_theme_css,
    scss_path,
)
from ._version import __version__

Preset = Literal["light", "dark", "auto"]
PlotSurface = Literal["clear", "opaque"]
Material = Literal["regular", "clear"]
Scene = Literal["default", "tahoe", "dusk", "mesh", "aurora", "harbor", "grove"]

_DEFAULT_PRIMARY = "#007AFF"
_DEFAULT_BLUR = 36
_DEFAULT_SATURATION = 200
_DEFAULT_RADIUS = "1.5rem"
_DEFAULT_INTENSITY = 0.5
_CLEAR_MATERIAL_INTENSITY = 0.12

GLASS_SCENES: tuple[str, ...] = (
    "default",
    "tahoe",
    "dusk",
    "mesh",
    "aurora",
    "harbor",
    "grove",
)

_FONT_STACK = (
    "-apple-system, BlinkMacSystemFont, "
    '"SF Pro Display", "SF Pro Text", "Segoe UI", '
    "Roboto, Helvetica, Arial, sans-serif"
)

# Bootstrap mixins used by glass.scss (same stubs as R overlay path).
_BOOTSTRAP_STUBS = """
@mixin media-breakpoint-up($name) {
  @if $name == sm {
    @media (min-width: 576px) { @content; }
  } @else if $name == md {
    @media (min-width: 768px) { @content; }
  } @else if $name == lg {
    @media (min-width: 992px) { @content; }
  } @else if $name == xl {
    @media (min-width: 1200px) { @content; }
  } @else {
    @content;
  }
}
"""


def _tokens(preset: Preset) -> dict[str, str]:
    # Match R .glass_tokens() so compiled CSS stays in the same dialect.
    if preset == "light":
        return {
            "body_bg": "#f2f2f7",
            "body_color": "#1d1d1f",
            "glass_bg": "rgba(255, 255, 255, 0.30)",
            "glass_bg_hover": "rgba(255, 255, 255, 0.41)",
            "glass_border": "rgba(255, 255, 255, 0.85)",
            "glass_shadow": "rgba(0, 0, 0, 0.10)",
            "glass_elevated_shadow": "rgba(0, 0, 0, 0.16)",
            "glass_highlight": "rgba(255, 255, 255, 1)",
            "glass_specular": "rgba(255, 255, 255, 0.95)",
            "glass_menu_bg": "rgba(255, 255, 255, 0.84)",
            "glass_menu_color": "#1d1d1f",
            "page_bg": (
                "linear-gradient(160deg, #eef1f8 0%, #f5f5f7 42%, "
                "#ebe8f4 78%, #e6eef8 100%)"
            ),
            "orb_1": "rgba(0, 122, 255, 0.18)",
            "orb_2": "rgba(175, 82, 222, 0.12)",
            "orb_3": "rgba(90, 200, 250, 0.14)",
        }
    return {
        "body_bg": "#000000",
        "body_color": "#f5f5f7",
        "glass_bg": "rgba(255, 255, 255, 0.16)",
        "glass_bg_hover": "rgba(255, 255, 255, 0.23)",
        "glass_border": "rgba(255, 255, 255, 0.55)",
        "glass_shadow": "rgba(0, 0, 0, 0.48)",
        "glass_elevated_shadow": "rgba(0, 0, 0, 0.62)",
        "glass_highlight": "rgba(255, 255, 255, 0.60)",
        "glass_specular": "rgba(255, 255, 255, 0.69)",
        "glass_menu_bg": "rgba(58, 58, 60, 0.79)",
        "glass_menu_color": "#f5f5f7",
        "page_bg": (
            "linear-gradient(160deg, #0a0a12 0%, #000000 45%, "
            "#100a16 80%, #060a14 100%)"
        ),
        "orb_1": "rgba(10, 132, 255, 0.28)",
        "orb_2": "rgba(191, 90, 242, 0.20)",
        "orb_3": "rgba(100, 210, 255, 0.16)",
    }


def _can_use_precompiled(
    primary: str,
    blur: float | int,
    saturation: float | int,
    radius: str,
) -> bool:
    return (
        (primary == _DEFAULT_PRIMARY or (
            isinstance(primary, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", primary)
            and not _libsass_available()
        ))
        and float(blur) == float(_DEFAULT_BLUR)
        and float(saturation) == float(_DEFAULT_SATURATION)
        and radius == _DEFAULT_RADIUS
    )


def _libsass_available() -> bool:
    try:
        import sass  # noqa: F401

        return True
    except ImportError:
        return False


def _js_bool(v: bool) -> str:
    return "true" if v else "false"


def _intensity_head_snippet() -> str:
    """Shared first-paint blend. Same file the R head script concatenates."""
    candidates = [js_dir() / "glass-intensity-head.js"]
    root = package_root()
    if root is not None:
        candidates.append(root / "inst" / "js" / "glass-intensity-head.js")
    for path in candidates:
        if path.is_file():
            return path.read_text(encoding="utf-8")
    return ""


def _deprecate_clear_material() -> None:
    warnings.warn(
        'material="clear" is deprecated and will be removed in a future release. '
        "Use intensity from 0 (Ultra Clear) to 1 (Tinted). "
        "When intensity is omitted, clear glass maps to intensity "
        f"{_CLEAR_MATERIAL_INTENSITY:.2f}.",
        DeprecationWarning,
        stacklevel=3,
    )


def _preset_head(
    *,
    preset: str,
    intensity: float,
    plot_surface: str,
    material: str,
    scene: str,
    flatten: bool,
    persist: bool,
    tint: bool,
    specular: bool,
    nav_morph: bool,
    ambient_motion: bool,
    primary: str,
    wallpaper: str | None,
    refraction: bool = True,
    morph: bool = True,
    press: bool = True,
    scroll_edge: bool = True,
    minimize_tabs: bool = True,
    icon_style: str = "clear",
    floating_sidebar: bool = False,
    pointer_specular: bool = True,
    nav_pill: bool = True,
    style: str = "default",
    motion: bool = True,
    font: str = "matched",
    design: str = "adaptive",
    controls: bool = False,
    density: str = "auto",
    performance: str = "auto",
) -> str:
    wall = "null" if not wallpaper else repr(wallpaper)
    scenes = ",".join(f"{s}:1" for s in GLASS_SCENES)
    return (
        "<script>(function(){"
        f"var p={preset!r};"
        f"var intensity={float(intensity):.4f};"
        f"var prim={primary!r};"
        f"var material={material!r};"
        f"var plotSurface={plot_surface!r};"
        f"var scene={scene!r};"
        f"var persist={_js_bool(persist)};"
        f"var wallpaper={wall};"
        f"var flatten={_js_bool(flatten)};"
        f"var scenes={{{scenes}}};"
        "var root=document.documentElement;"
        "if(persist){try{"
        "var key='shinyglass:'+((location.pathname||'/').replace(/\\/$/, '')||'/');"
        "var raw=localStorage.getItem(key);"
        "if(raw){var st=JSON.parse(raw);"
        "if(st.preset==='light'||st.preset==='dark'||st.preset==='auto')p=st.preset;"
        "if(typeof st.intensity==='number')intensity=st.intensity;"
        "if(typeof st.primary==='string'&&st.primary)prim=st.primary;"
        "if(st.material==='clear'||st.material==='regular')material=st.material;"
        "if(st.plotSurface==='clear'||st.plotSurface==='opaque')plotSurface=st.plotSurface;"
        "if(st.scene&&scenes[st.scene])scene=st.scene;"
        "root.dataset.glassPersistRestored='true';}"
        "}catch(e){}}"
        "try{var q=new URLSearchParams(location.search||'');"
        "var qf=q.get('glass_flatten');"
        "if(qf==='1'||qf==='true'||qf==='on')flatten=true;}catch(e){}"
        "root.dataset.glassPersist=persist?'true':'false';"
        "root.dataset.glassMode=p;"
        "function resolve(mode){"
        "if(mode==='auto'){try{"
        "return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';"
        "}catch(e){return 'light';}}"
        "return mode==='dark'?'dark':'light';}"
        "root.dataset.glassPreset=resolve(p);"
        "root.dataset.glassMaterial=material;"
        "root.dataset.glassPlotSurface=plotSurface;"
        "root.dataset.glassScene=scene;"
        "root.dataset.glassFlatten=flatten?'true':'false';"
        "root.dataset.glassIntensity=String(intensity);"
        "root.style.setProperty('--glass-intensity',String(intensity));"
        f"root.dataset.glassTint='{_js_bool(tint)}';"
        f"root.dataset.glassSpecular='{_js_bool(specular)}';"
        f"root.dataset.glassNavMorph='{_js_bool(nav_morph)}';"
        f"root.dataset.glassAmbientMotion='{_js_bool(ambient_motion)}';"
        f"root.dataset.glassRefraction='{_js_bool(refraction)}';"
        f"root.dataset.glassMorph='{_js_bool(morph)}';"
        f"root.dataset.glassPress='{_js_bool(press)}';"
        f"root.dataset.glassScrollEdge='{_js_bool(scroll_edge)}';"
        f"root.dataset.glassMinimizeTabs='{_js_bool(minimize_tabs)}';"
        f"root.dataset.glassIconStyle={icon_style!r};"
        f"root.dataset.glassFloatingSidebar='{_js_bool(floating_sidebar)}';"
        f"root.dataset.glassPointerSpecular='{_js_bool(pointer_specular)}';"
        f"root.dataset.glassNavPill='{_js_bool(nav_pill)}';"
        f"root.dataset.glassStyle={style!r};"
        f"root.dataset.glassMotion='{_js_bool(motion)}';"
        f"root.dataset.glassDesign={design!r};root.dataset.glassControls='{_js_bool(controls)}';"
        f"root.dataset.glassDensity={density!r};root.dataset.glassPerformance={performance!r};"
        f"root.dataset.glassFont={font!r};"
        "try{var ua=navigator.userAgentData&&navigator.userAgentData.platform||navigator.platform||'';"
        "if(/Mac|iPhone|iPad|iPod/i.test(ua))root.dataset.glassApple='true';}catch(e){}"
        "root.style.setProperty('--glass-ior','1.5');"
        "if(prim){root.dataset.glassPrimary=prim;"
        "root.style.setProperty('--bs-primary',prim);"
        "root.style.setProperty('--glass-primary',prim);"
        "root.style.setProperty('--glass-accent',prim);}"
        "if(wallpaper){root.dataset.glassWallpaper='true';"
        "root.style.setProperty('--glass-wallpaper','url(\"'+wallpaper+'\")');}"
        + _intensity_head_snippet()
        + "})();</script>"
    )


class GlassTheme(Theme):
    """``ui.Theme`` subclass that also ships shiny-glass.js + preset marker.

    When ``precompiled_css`` is set, Bootstrap+glass CSS is loaded from that
    file (no runtime libsass). Otherwise Sass is compiled like the R package.
    """

    def __init__(
        self,
        preset: Preset,
        *args,
        precompiled_css: Path | None = None,
        plot_surface: str = "clear",
        intensity: float = _DEFAULT_INTENSITY,
        material: str = "regular",
        scene: str = "default",
        flatten: bool = False,
        persist: bool = False,
        tint: bool = True,
        specular: bool = True,
        nav_morph: bool = True,
        ambient_motion: bool = True,
        primary: str = _DEFAULT_PRIMARY,
        wallpaper: str | None = None,
        refraction: bool = True,
        morph: bool = True,
        press: bool = True,
        scroll_edge: bool = True,
        minimize_tabs: bool = True,
        icon_style: str = "clear",
        floating_sidebar: bool = False,
        pointer_specular: bool = True,
        nav_pill: bool = True,
        style: str = "default",
        motion: bool = True,
        font: str = "matched",
        design: str = "adaptive",
        controls: bool = False,
        density: str = "auto",
        performance: str = "auto",
        mobile: bool = False,
        **kwargs,
    ):
        super().__init__(*args, **kwargs)
        self._glass_preset = preset
        self._precompiled_css = precompiled_css
        self._plot_surface = "opaque" if plot_surface == "opaque" else "clear"
        self._intensity = float(intensity)
        self._material = "clear" if material == "clear" else "regular"
        self._scene = scene if scene in GLASS_SCENES else "default"
        self._flatten = bool(flatten)
        self._persist = bool(persist)
        self._tint = bool(tint)
        self._specular = bool(specular)
        self._nav_morph = bool(nav_morph)
        self._ambient_motion = bool(ambient_motion)
        self._primary = primary
        self._wallpaper = wallpaper
        self._refraction = bool(refraction)
        self._morph = bool(morph)
        self._press = bool(press)
        self._scroll_edge = bool(scroll_edge)
        self._minimize_tabs = bool(minimize_tabs)
        self._icon_style = icon_style if icon_style in ("clear", "color", "all") else "clear"
        self._floating_sidebar = bool(floating_sidebar)
        self._pointer_specular = bool(pointer_specular)
        self._nav_pill = bool(nav_pill)
        self._style = style if style in ("default", "clear", "tinted") else "default"
        self._motion = bool(motion)
        self._mobile = mobile
        self._design, self._controls = design, controls
        self._density, self._performance = density, performance
        self._font = "system" if font == "system" else "matched"

    def _html_dependencies(self) -> list[HTMLDependency]:
        if self._precompiled_css is not None:
            css_path = Path(self._precompiled_css)
            deps: list[HTMLDependency] = [
                HTMLDependency(
                    name=f"shinyglass-theme-{self._glass_preset}",
                    version=__version__,
                    source={"subdir": str(css_path.parent)},
                    stylesheet={"href": css_path.name},
                    all_files=False,
                )
            ]
        else:
            deps = list(super()._html_dependencies())

        js_src = str(runtime_dir())
        deps.append(
            HTMLDependency(
                name="shinyglass-preset",
                version=__version__,
                head=_preset_head(
                    preset=self._glass_preset,
                    intensity=self._intensity,
                    plot_surface=self._plot_surface,
                    material=self._material,
                    scene=self._scene,
                    flatten=self._flatten,
                    persist=self._persist,
                    tint=self._tint,
                    specular=self._specular,
                    nav_morph=self._nav_morph,
                    ambient_motion=self._ambient_motion,
                    primary=self._primary,
                    wallpaper=self._wallpaper,
                    refraction=self._refraction,
                    morph=self._morph,
                    press=self._press,
                    scroll_edge=self._scroll_edge,
                    minimize_tabs=self._minimize_tabs,
                    icon_style=self._icon_style,
                    floating_sidebar=self._floating_sidebar,
                    pointer_specular=self._pointer_specular,
                    nav_pill=self._nav_pill,
                    style=self._style,
                    motion=self._motion,
                    font=self._font,
                    design=self._design, controls=self._controls,
                    density=self._density, performance=self._performance,
                ),
            )
        )
        deps.append(
            HTMLDependency(
                name="shinyglass",
                version=__version__,
                source={"subdir": js_src},
                script={"src": "shiny-glass.js"},
                all_files=False,
            )
        )
        deps.append(
            HTMLDependency(
                name="shinyglass-ios27",
                version=__version__,
                source={"subdir": js_src},
                script={"src": "glass-ios27.js"},
                all_files=False,
            )
        )
        if self._mobile:
            deps.append(
                HTMLDependency(
                    name="shinyglass-mobile",
                    version=__version__,
                    source={"subdir": js_src},
                    script={"src": "glass-mobile.js"},
                    all_files=False,
                )
            )
        extra_tokens = getattr(self, "_glass_tokens", None)
        if extra_tokens:
            css = ":root{" + "".join(f"{k}:{v};" for k, v in extra_tokens.items()) + "}"
            deps.append(
                HTMLDependency(
                    name="shinyglass-tokens",
                    version=__version__,
                    head=f'<style data-shinyglass-tokens="true">{css}</style>',
                )
            )
        if self._font == "matched":
            deps.append(
                HTMLDependency(
                    name="shinyglass-inter",
                    version="4.1",
                    source={"subdir": str(_package_static() / "fonts" / "inter")},
                    stylesheet={"href": "shinyglass-inter.css"},
                    all_files=True,
                )
            )
        return deps

    def to_css(self, compile_args=None) -> str:
        if self._precompiled_css is not None:
            return Path(self._precompiled_css).read_text(encoding="utf-8")
        return super().to_css(compile_args=compile_args)


def _with_tokens(theme: GlassTheme, tokens: Mapping[str, Any] | None) -> GlassTheme:
    if not tokens:
        return theme
    from .tokens import glass_add_tokens

    return glass_add_tokens(theme, tokens)


def glass_theme(
    preset: Preset = "auto",
    primary: str = _DEFAULT_PRIMARY,
    blur: float | int = _DEFAULT_BLUR,
    saturation: float | int = _DEFAULT_SATURATION,
    radius: str = _DEFAULT_RADIUS,
    intensity: float | None = None,
    plot_surface: str | None = None,
    material: str = "regular",
    scene: str = "default",
    wallpaper: str | None = None,
    flatten: bool = False,
    persist: bool = False,
    tint: bool = True,
    specular: bool = True,
    nav_morph: bool = True,
    ambient_motion: bool = True,
    refraction: bool = True,
    morph: bool = True,
    press: bool = True,
    scroll_edge: bool = True,
    minimize_tabs: bool = True,
    icon_style: str = "clear",
    floating_sidebar: bool = False,
    pointer_specular: bool = True,
    nav_pill: bool = True,
    style: str = "default",
    motion: bool = True,
    font: str = "matched",
    design: str = "adaptive",
    controls: bool = False,
    density: str = "auto",
    performance: str = "auto",
    mobile: bool | None = None,
    *,
    tokens: Mapping[str, Any] | None = None,
    base: str | None = None,
    _allow_compile: bool = False,
) -> GlassTheme:
    """Liquid Glass theme for Shiny for Python.

    Mirrors the R ``shinyglass::glass_theme()`` API. Pass the result to
    ``theme=`` on any ``shiny.ui.page_*`` function (or Express
    ``ui.page_opts(theme=...)``).

    Intensity, ``plot_surface``, scene, flatten, persist, and JS knobs are
    applied in the early head script and shared ``shiny-glass.js`` — they do
    **not** require libsass. Six-digit hex accents also work at runtime.
    Install ``shinyglass[theme]`` to compile a custom Bootstrap palette,
    blur, saturation, radius, or base theme.

    Parameters
    ----------
    preset
        ``"light"``, ``"dark"``, or ``"auto"``.
    primary
        Accent color for buttons, links, and focus rings.
    blur
        Backdrop blur radius in pixels.
    saturation
        Backdrop saturation percentage.
    radius
        Default border radius for glass surfaces (CSS length).
    intensity
        Ultra Clear (``0``) to Tinted (``1``). Default ``0.5`` (the iOS 27
        midpoint).
    plot_surface
        ``"opaque"`` (default) for calm plot and table panels or
        ``"clear"`` (classic design) for wallpaper show-through.
    design
        ``"adaptive"`` (default), ``"classic"``, or ``"minimal"``.
    mobile
        Adapt navigation for phones. Enabled for the adaptive design by default.
    controls
        Show the optional client-side appearance menu.
    density
        ``"auto"``, ``"comfortable"``, or ``"compact"``.
    performance
        ``"auto"``, ``"full"``, or ``"light"``.
    material
        ``"regular"``. ``"clear"`` is deprecated and maps to intensity
        ``0.12`` when ``intensity`` is omitted.
    scene
        Named wallpaper pack: ``default``, ``tahoe``, ``dusk``, ``mesh``,
        ``aurora``, ``harbor``, ``grove``.
    wallpaper
        Optional https / data-URI / site-relative photo. Blurred and washed.
    flatten
        Start in print / screenshot flatten mode (no backdrop blur).
    persist
        Remember preset, intensity, accent, material, plot surface, and scene.
    tint, specular, nav_morph, ambient_motion
        JS behavior knobs (same defaults as R).
    pointer_specular
        Move the specular highlight with the mouse on glass surfaces. Fine
        pointers only; off under reduced motion.
    nav_pill
        Turn the compact navbar into a rounded pill on wide screens while
        scrolling down.
    style
        ``"default"``, ``"clear"`` (intensity ``0.12``), or ``"tinted"``
        (intensity ``1``, the most readable). Only sets intensity when
        ``intensity`` is not given.
    motion
        ``False`` turns off every motion effect in one switch.
    font
        ``"matched"`` (default) adds a bundled Inter as the next choice after
        the Apple system font. ``"system"`` skips it.
    tokens
        Optional mapping of CSS token overrides, the same as calling
        :func:`glass_add_tokens` on the result.
    base
        Shiny ``Theme`` preset base. Defaults to ``"bootstrap"`` for both modes. Ignored when loading precompiled CSS.
    """
    if design not in ("classic", "adaptive", "minimal"):
        raise ValueError("Unknown design")
    if density not in ("auto", "compact", "comfortable"):
        raise ValueError("Unknown density")
    if performance not in ("auto", "full", "light"):
        raise ValueError("Unknown performance")
    if mobile is None:
        mobile = design == "adaptive"
    if not isinstance(mobile, bool):
        raise TypeError("mobile must be a boolean")
    if not isinstance(controls, bool):
        raise TypeError("controls must be a boolean")
    if plot_surface is None:
        plot_surface = "clear" if design == "classic" else "opaque"
    if preset not in ("light", "dark", "auto"):
        raise ValueError('preset must be "light", "dark", or "auto"')
    if plot_surface not in ("clear", "opaque"):
        raise ValueError('plot_surface must be "clear" or "opaque"')
    if material not in ("regular", "clear"):
        raise ValueError('material must be "regular" or "clear"')
    if material == "clear":
        _deprecate_clear_material()
        if intensity is None:
            intensity = _CLEAR_MATERIAL_INTENSITY
    if style not in ("default", "clear", "tinted"):
        raise ValueError('style must be "default", "clear", or "tinted"')
    if font not in ("matched", "system"):
        raise ValueError('font must be "matched" or "system"')
    if intensity is None and style == "clear":
        intensity = 0.12
    if intensity is None and style == "tinted":
        intensity = 1.0
    if intensity is None:
        intensity = _DEFAULT_INTENSITY
    if not motion:
        ambient_motion = morph = press = nav_morph = minimize_tabs = False
        pointer_specular = nav_pill = False
    if scene not in GLASS_SCENES:
        raise ValueError(f"scene must be one of {GLASS_SCENES}")
    if not 0.0 <= float(intensity) <= 1.0:
        raise ValueError("intensity must be between 0 and 1")
    if icon_style not in ("clear", "color", "all"):
        raise ValueError('icon_style must be "clear", "color", or "all"')

    # JS-only knobs (intensity, scene, flatten, persist, plot_surface) keep
    # the precompiled CSS path — they do not need a Sass recompile.
    use_precompiled = (
        not _allow_compile
        and _can_use_precompiled(primary, blur, saturation, radius)
        and has_vendored_static()
        and base is None
    )

    theme_kwargs = dict(
        plot_surface=plot_surface,
        intensity=float(intensity),
        material=material,
        scene=scene,
        flatten=flatten,
        persist=persist,
        tint=tint,
        specular=specular,
        nav_morph=nav_morph,
        ambient_motion=ambient_motion,
        primary=primary,
        wallpaper=wallpaper,
        refraction=refraction,
        morph=morph,
        press=press,
        scroll_edge=scroll_edge,
        minimize_tabs=minimize_tabs,
        icon_style=icon_style,
        floating_sidebar=floating_sidebar,
        pointer_specular=pointer_specular,
        nav_pill=nav_pill,
        style=style,
        motion=motion,
        font=font,
        design=design, controls=controls, density=density, performance=performance, mobile=mobile,
    )

    if use_precompiled:
        css_preset = "light" if preset == "auto" else preset
        css_path = precompiled_theme_css(css_preset)
        theme = GlassTheme(
            preset,
            "bootstrap",
            name=f"shinyglass-{preset}",
            precompiled_css=css_path,
            **theme_kwargs,
        )
        return _with_tokens(theme, tokens)

    if not _libsass_available():
        raise ImportError(
            "Custom shinyglass themes (or missing precompiled CSS) require "
            'libsass. Install with: pip install "shinyglass[theme]" '
            "or pip install libsass"
        )

    pack = _tokens("light")
    base_preset = base or "bootstrap"
    scss = scss_path()
    glass_rules = scss.read_text(encoding="utf-8")

    theme = GlassTheme(
        preset,
        base_preset,
        name=f"shinyglass-{preset}",
        include_paths=[str(scss.parent)],
        precompiled_css=None,
        **theme_kwargs,
    )

    theme = theme.add_defaults(
        primary=primary,
        success="#34C759",
        danger="#FF3B30",
        warning="#FF9500",
        info="#5AC8FA",
        body_bg=pack["body_bg"],
        body_color=pack["body_color"],
        font_family_sans_serif=_FONT_STACK,
        border_radius="1.1rem",
        border_radius_lg=radius,
        border_radius_sm="0.85rem",
        card_border_width="1px",
        card_border_color=pack["glass_border"],
        input_border_color=pack["glass_border"],
        navbar_padding_y="0.75rem",
        btn_font_weight=600,
        btn_font_size="0.9375rem",
        btn_line_height=1.2,
        btn_padding_y=".55rem",
        btn_padding_x="1.2rem",
        btn_border_width="1px",
        min_contrast_ratio=3 if design == "classic" else 4.5,
        component_active_color="#ffffff" if design == "classic" else "color-contrast($primary)",
        form_check_input_checked_color="#ffffff",
        form_check_input_indeterminate_color="#ffffff",
        form_switch_checked_color="#ffffff",
        pagination_active_color="#ffffff" if design == "classic" else "color-contrast($primary)",
        glass_bg=pack["glass_bg"],
        glass_bg_hover=pack["glass_bg_hover"],
        glass_border=pack["glass_border"],
        glass_shadow=pack["glass_shadow"],
        glass_elevated_shadow=pack["glass_elevated_shadow"],
        glass_blur=f"{blur}px",
        glass_saturate=f"{saturation}%",
        glass_radius=radius,
        glass_highlight=pack["glass_highlight"],
        glass_specular=pack["glass_specular"],
        glass_menu_bg=pack["glass_menu_bg"],
        glass_menu_color=pack["glass_menu_color"],
        glass_page_bg=pack["page_bg"],
        glass_orb_1=pack["orb_1"],
        glass_orb_2=pack["orb_2"],
        glass_orb_3=pack["orb_3"],
    )

    theme = theme.add_rules(_BOOTSTRAP_STUBS, glass_rules)
    return _with_tokens(theme, tokens)


def update_glass_theme(
    session: Any,
    *,
    preset: str | None = None,
    intensity: float | None = None,
    plot_surface: str | None = None,
    scene: str | None = None,
    flatten: bool | None = None,
    primary: str | None = None,
    material: str | None = None,
    ambient_motion: bool | None = None,
    tint: bool | None = None,
    tokens: Mapping[str, str] | None = None,
    refraction: bool | None = None,
    morph: bool | None = None,
    press: bool | None = None,
    scroll_edge: bool | None = None,
    minimize_tabs: bool | None = None,
    icon_style: str | None = None,
    floating_sidebar: bool | None = None,
    pointer_specular: bool | None = None,
    nav_pill: bool | None = None,
    style: str | None = None,
    motion: bool | None = None,
    design: str | None = None,
    density: str | None = None,
    performance: str | None = None,
    specular: bool | None = None,
    nav_morph: bool | None = None,
    contrast: str | None = None,
    transparency: str | None = None,
    text_size: str | None = None,
) -> None:
    """Queue one live theme update using the public Shiny session API.

    Call inside a regular reactive effect or a module. Shiny delivers the
    update after the session flush, including effects without any outputs.
    This function is synchronous. The flush callback awaits the network I/O.
    """
    payload: dict[str, Any] = {}
    for key, value, options in (
        ("design", design, ("classic", "adaptive", "minimal")),
        ("density", density, ("auto", "compact", "comfortable")),
        ("performance", performance, ("auto", "full", "light")),
        ("contrast", contrast, ("system", "more")),
        ("transparency", transparency, ("system", "reduce")),
        ("text_size", text_size, ("system", "large", "larger")),
    ):
        if value is not None:
            if value not in options:
                raise ValueError(f"Unknown {key}")
            payload[key] = value
    for key, flag in (
        ("tint", tint), ("ambient_motion", ambient_motion), ("flatten", flatten),
        ("refraction", refraction), ("morph", morph), ("press", press),
        ("scroll_edge", scroll_edge), ("minimize_tabs", minimize_tabs),
        ("floating_sidebar", floating_sidebar), ("pointer_specular", pointer_specular),
        ("nav_pill", nav_pill), ("motion", motion), ("specular", specular),
        ("nav_morph", nav_morph),
    ):
        if flag is not None:
            if not isinstance(flag, bool):
                raise ValueError(f"{key} must be a boolean")
            payload[key] = flag
    if preset is not None:
        if preset not in ("light", "dark", "auto"):
            raise ValueError('preset must be "light", "dark", or "auto"')
        payload["preset"] = preset
    if intensity is not None:
        if not 0.0 <= float(intensity) <= 1.0:
            raise ValueError("intensity must be between 0 and 1")
        payload["intensity"] = float(intensity)
    if plot_surface is not None:
        if plot_surface not in ("clear", "opaque"):
            raise ValueError('plot_surface must be "clear" or "opaque"')
        payload["plot_surface"] = plot_surface
    if scene is not None:
        if scene not in GLASS_SCENES:
            raise ValueError(f"scene must be one of {GLASS_SCENES}")
        payload["scene"] = scene
    if primary is not None:
        from .controls import glass_system_colors

        if not isinstance(primary, str) or not primary.strip():
            raise ValueError("primary must be a non-empty color")
        colors = {key.lower(): color for key, color in glass_system_colors().items()}
        payload["primary"] = colors.get(primary.strip().lower(), primary.strip())
    if material is not None:
        if material not in ("regular", "clear"):
            raise ValueError('material must be "regular" or "clear"')
        payload["material"] = material
        if material == "clear":
            _deprecate_clear_material()
            if intensity is None:
                payload["intensity"] = _CLEAR_MATERIAL_INTENSITY
    if icon_style is not None:
        if icon_style not in ("clear", "color", "all"):
            raise ValueError('icon_style must be "clear", "color", or "all"')
        payload["icon_style"] = icon_style
    if style is not None:
        if style not in ("default", "clear", "tinted"):
            raise ValueError('style must be "default", "clear", or "tinted"')
        payload["style"] = style
        if intensity is None and style in ("clear", "tinted"):
            payload["intensity"] = 0.12 if style == "clear" else 1.0
    if tokens:
        from .tokens import _normalize_tokens

        normalized = _normalize_tokens(tokens)
        if normalized:
            payload["tokens"] = normalized
    if not payload:
        return
    messages: list[tuple[str, Any]] = [("shinyglass", payload)]
    if preset is not None:
        messages.append(("glassPreset", preset))

    send = session.send_custom_message
    if iscoroutinefunction(send):
        # AppSession and SessionProxy both expose an async sender. Await it
        # on the owning session so exceptions follow Shiny's error handling
        # and a legacy preset cannot overtake its accompanying settings.
        async def flush() -> None:
            for name, value in messages:
                await send(name, value)

        session.on_flushed(flush, once=True)
    else:
        # Some embedding hosts have a synchronous, immediately sending API.
        for name, value in messages:
            send(name, value)


def _css_width(width: str | float | None) -> str | None:
    if width is None:
        return None
    if isinstance(width, (int, float)) and not isinstance(width, bool):
        return f"width:{width}px;"
    return f"width:{width};"


def glass_intensity_slider(
    id: str = "glass_intensity",
    *,
    label: str | None = "Liquid Glass",
    value: float | None = None,
    min: float = 0,
    max: float = 1,
    step: float = 0.01,
    min_label: str = "Ultra Clear",
    max_label: str = "Tinted",
    preview: bool = True,
    width: str | float | None = None,
) -> Tag:
    """iOS-style Ultra Clear to Tinted control (same markup as R).

    The shared JS binds ``[data-glass-intensity-input]`` so the slider
    updates glass live without a Python observer. When ``value`` is ``None``
    the slider starts at the theme default and follows the page intensity.
    ``min``, ``max`` and ``step`` set the range (inside 0 to 1). ``preview``
    shows three small glass chips as a live sample.
    """
    import builtins

    nums = (min, max, step)
    if not (
        all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in nums)
        and all(float(x) == float(x) and abs(float(x)) != float("inf") for x in nums)
        and step > 0
        and 0 <= min < max <= 1
    ):
        raise ValueError(
            "min, max, and step must be finite numbers with "
            "0 <= min < max <= 1 and step > 0"
        )
    explicit = value is not None
    if explicit:
        value = float(value)
        if not 0.0 <= value <= 1.0:
            raise ValueError("value must be between 0 and 1")
        if not min <= value <= max:
            raise ValueError("value must be within min and max")
    else:
        value = builtins.min(max, builtins.max(min, _DEFAULT_INTENSITY))

    chips = (
        tags.div(
            tags.div("Clear", cls="glass-intensity-chip"),
            tags.div("Default", cls="glass-intensity-chip"),
            tags.div("Tinted", cls="glass-intensity-chip"),
            cls="glass-intensity-preview",
        )
        if preview
        else None
    )
    range_attrs: dict[str, str] = {
        "aria-valuemin": str(min),
        "aria-valuemax": str(max),
    }
    if label is None:
        range_attrs["aria-label"] = "Liquid Glass intensity"
    else:
        range_attrs["aria-labelledby"] = f"{id}-label"
    outer_attrs: dict[str, str] = {"data-glass-intensity-input": id}
    if explicit:
        outer_attrs["data-glass-initial-intensity"] = str(value)
    return tags.div(
        (
            tags.label(label, cls="control-label", id=f"{id}-label", **{"for": id})
            if label is not None
            else None
        ),
        tags.div(
            tags.span(min_label, cls="glass-intensity-end glass-intensity-end--min"),
            tags.div(
                tags.div(cls="glass-intensity-fill"),
                tags.div(cls="glass-intensity-thumb", **{"aria-hidden": "true"}),
                tags.input(
                    type="range",
                    cls="glass-intensity-range form-range",
                    id=id,
                    min=str(min),
                    max=str(max),
                    step=str(step),
                    value=str(value),
                    **range_attrs,
                ),
                cls="glass-intensity-track",
            ),
            tags.span(max_label, cls="glass-intensity-end glass-intensity-end--max"),
            cls="glass-intensity-row",
        ),
        chips,
        tags.span(
            "Matches Settings -> Appearance -> Liquid Glass "
            "(Ultra Clear through Tinted).",
            cls="glass-intensity-hint",
        ),
        cls="form-group shiny-input-container glass-intensity-slider",
        style=_css_width(width),
        **outer_attrs,
    )
