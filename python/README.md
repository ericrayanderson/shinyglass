# shinyglass (Python)

Liquid Glass themes for **Shiny for Python**, sharing design assets with the R
package under [`inst/`](https://github.com/ericrayanderson/shinyglass/tree/main/inst).

## Start with your existing app

For a Shiny Core app, change the import for `App`. Keep your existing
`App(app_ui, server)` call, page and static assets.

```diff
- from shiny import App
+ from shinyglass import glass_app as App
```

If the original import also includes `ui` or `render`, keep those names
in `from shiny import ui, render`. You can also import `glass_app` by its
own name and call `app = glass_app(app_ui, server)`. For a framework,
wrap the completed UI once in `glass(app_ui)`. If an HTML tag or tag list
is the whole UI, the launcher can style it without adding Bootstrap.

### Try it without editing your app

With shinyglass 1.0.0 or later installed, run this in a trusted app's folder.

```bash
python -m shinyglass
```

This runs an `app.py` with a direct `app = App(...)` call and applies the
launcher change in memory. Pass a directory or file and optional
`--port 8080` or `--launch-browser`. Stop with Ctrl+C. Run it again to
pick up edits. The app and its imports execute as usual and can have side
effects. To see the edit without executing any code from the app, run
`shinyglass.glass_migrate("app.py")` in Python.

## Install

Use Python 3.9 or later with Shiny 1.2.0 or later and htmltools 0.6.0 or
later. Shiny 1.2 introduced support for all the dependencies that a custom
theme can return. Check these versions if your app pins dependencies.

### Install 1.0

While PyPI carries an earlier version, install from GitHub.

```bash
python -m pip install "git+https://github.com/ericrayanderson/shinyglass.git#subdirectory=python"
```

Once 1.0.0 is available on PyPI, use `python -m pip install "shinyglass>=1.0.0"`.

### From a git checkout (developers)

```bash
cd python
pip install -e ".[dev,theme]"
python scripts/vendor_assets.py   # compile CSS/JS into src/shinyglass/static/
pytest
```

### From a built wheel

```bash
cd python
python scripts/vendor_assets.py
python -m build --wheel
pip install dist/shinyglass-*.whl
```

Default themes use **precompiled CSS**. **libsass is not required** at runtime.
Six-digit hex accents work through CSS variables, including every built-in
profile. Install the optional extra to compile the accent into Bootstrap
itself, or to change the base theme, blur, saturation or radius:

```bash
pip install "shinyglass[theme]"   # pulls libsass
```

## Reuse a look

```python
from shinyglass import glass_app, glass_profile, glass_export_profile, glass_import_profile

look = glass_profile("studio", primary="#006747")
app = glass_app(app_ui, server, config=look)
glass_export_profile(look, file="studio.json")
```

Use `glass_import_profile(file="studio.json")` in another R or Python app.
The file only carries portable appearance choices. The app can override
individual settings, for example with `preset="auto"`.

## Usage

```python
from shiny import App, ui
from shinyglass import glass_theme

app_ui = ui.page_sidebar(
    ui.sidebar("Filters", ui.input_text("q", "Query")),
    ui.card(ui.card_header("Hello"), "Glass content"),
    theme=glass_theme(preset="light"),  # or "dark"
)

app = App(app_ui, None)
```

### Theme parameters

| Argument | Default | |
| --- | --- | --- |
| `preset` | `"auto"` | `"light"`, `"dark"`, or `"auto"` |
| `primary` | `"#007AFF"` | Six-digit hex accent |
| `blur` | `36` | Backdrop blur px |
| `saturation` | `200` | Backdrop saturate % |
| `radius` | `"1.5rem"` | Corner radius |
| `intensity` | `0.5` | Ultra Clear (`0`) to Tinted (`1`) on the app's own scale. |
| `plot_surface` | `"opaque"` | Adaptive mode protects plot and table contrast |
| `scene` | `"default"` | Named, local daylight, seasonal or procedural scenes from `glass_scenes()` |
| `flatten` | `False` | Print / screenshot mode (or `?glass_flatten=1`) |
| `persist` | `False` | Remember preset, intensity, scene, plot surface |
| `refraction` | `True` | Chromium squircle lens. Safari/Firefox keep blur and tint |
| `morph` | `True` | Spring the active pill. Menus scale out of the trigger |
| `press` | `True` | Springy press on buttons and nav links |
| `scroll_edge` | `True` | Toolbar backing while content scrolls underneath |
| `minimize_tabs` | `True` | Shrink tab bars on scroll down |
| `icon_style` | `"clear"` | Monochrome bar icons. `"color"` keeps author colors |
| `floating_sidebar` | `False` | Opt-in detached sidebar |
| `pointer_specular` | `True` | Highlight follows the mouse over glass surfaces |
| `nav_pill` | `True` | Desktop top bar shrinks to a pill while scrolling down |
| `style` | `"default"` | `"clear"` or `"tinted"` sets the starting intensity |
| `motion` | `True` | `False` turns off every motion effect |
| `font` | `"matched"` | Bundled Inter (SIL OFL 1.1, served locally) off Apple devices. `"system"` skips it |

### Live changes

Call the helper in a regular reactive effect. It queues the change on the
current Shiny session and awaits delivery during the session flush.
Omitted settings retain their values. System accessibility settings
take priority.

```python
from shiny import reactive
from shinyglass import update_glass_theme

def server(input, output, session):
    @reactive.effect
    @reactive.event(input.night)
    def switch_to_night():
        update_glass_theme(session, preset="dark", density="comfortable")
```

This example expects a button named `night`. The
[live settings reference](https://github.com/ericrayanderson/shinyglass/blob/main/frontend/PROTOCOL.md)
lists all fields and their accepted values.

### Controls and tokens

These helpers match the R functions of the same names. Inputs take `id`
instead of `inputId`, and choice dicts map values to labels like
`ui.input_select()`.

```python
from shiny import App, reactive, ui
import shinyglass as sg

theme = sg.glass_add_tokens(sg.glass_theme(preset="auto"), blur="28px")

app_ui = ui.page_sidebar(
    ui.sidebar(
        sg.glass_theme_toggle(),
        sg.glass_preset_input(),
        sg.glass_accent_input(),
        sg.glass_scene_input(),
        ui.input_action_button("flat", "Flatten for capture"),
    ),
    ui.card(ui.card_header("Hello"), "Glass content"),
    title="Controls demo",
    theme=theme,
)


def server(input, output, session):
    sg.observe_glass_theme_toggle(input, session)
    sg.observe_glass_preset_input(input, session)
    sg.observe_glass_accent(input, session)
    sg.observe_glass_scene(input, session)

    @reactive.effect
    @reactive.event(input.flat)
    def _():
        sg.glass_flatten(session, True)


app = App(app_ui, server)
```

| Helper | What it does |
| --- | --- |
| `glass_theme_toggle()` | Light / Dark / Auto button group |
| `glass_preset_input()` | Light / Dark / Auto select, applied as soon as it changes |
| `glass_accent_input()` | iOS accent color wells (`glass_system_colors()`) |
| `glass_scene_input()` | Wallpaper scene select (`glass_scenes()`) |
| `observe_glass_*()` | Echo those inputs through `update_glass_theme()` on the server |
| `glass_flatten(session, on)` | Turn blur off for print, PDF, and screenshots |
| `glass_css_tokens()` | Catalog of public `--glass-*` CSS variables |
| `glass_token_pack(preset)` | Default variable values for light or dark |
| `glass_add_tokens(theme, ...)` | Override variables on a theme without editing SCSS |
| `glass_plot_surface_input()` | Clear / Opaque select for chart and table panels |
| `glass_plot_colors(preset)` | Ink, grid, fill, and paper colors for plots |
| `glass_resolved_preset(input)` | `"light"` or `"dark"`, with Auto resolved to what the page shows |
| `observe_glass(input, session)` | Wire the toggle, intensity slider, and accent observers at once |

## Start from an example

```python
from shinyglass import glass_demo, glass_project

print(glass_demo())
glass_demo("maps", file="app.py")
glass_project("hikes", "mobile")
```

Use `shiny run app.py` for the map or `shiny run hikes/app.py` for a
home screen app with sample walks, a chart and a time calculator.
The files are yours to edit. The helpers leave existing files in place.

For installation on an existing app, run
`glass_install_files("www", name="My app")` from shinyglass once.
Serve that folder as the app's static assets. Include
`glass_mobile(installable=True)` in the page header. Deploy to an HTTPS
path with a trailing slash. Replace the supplied icons if desired.
The service worker handles a failed visit with a reconnect link.
It leaves an existing host worker in place and never caches app data.
A running server is required.

## Demo

```bash
cd python
shiny run examples/app_sidebar.py
```

## Shared assets

| Path | Role |
| --- | --- |
| `../frontend/` | Shared styles, scripts and design tokens |
| `../inst/scss/glass.scss` | Generated theme for R and Python |
| `../inst/js/shiny-glass.js` | Shared JS |
| `src/shinyglass/static/` | **Vendored** copy + precompiled `theme-*.css` (ships in wheel) |
| `scripts/vendor_assets.py` | Build step: copy + compile |
| `hatch_build.py` | Hatch hook re-vendors when monorepo `inst/` is present |

Asset resolution order at runtime:

1. Package `static/` (wheel / vendored)
2. Monorepo `inst/` via `SHINYGLASS_PKG_ROOT` or path walk (editable dev)

## Tests & CI

```bash
pytest
```

GitHub Actions (`.github/workflows/python.yml`):

1. Editable install + vendor + sync check + pytest  
2. Build wheel, install in a **clean venv** with no monorepo `inst/`, re-run tests  

## R / Python feature scope

R is the primary implementation. The Python package covers the same theme,
controls, and plot color helpers. A CI check (`tools/api_parity.py`) fails when
an R export has no Python counterpart, or when argument names differ, unless
the item is listed with a reason in `tools/api-parity-allow.toml`. That file
lists what stays R only, such as the ggplot2, gt, DT, and shinyreact helpers.

| Feature | R | Python |
| --- | --- | --- |
| Presets | Light / Dark / Auto | Light / Dark / Auto |
| Live preset / accent updates | Public server and UI helpers | `update_glass_theme()` + shared JS |
| Intensity / material controls | Public API and slider | `intensity=` + `glass_intensity_slider()` |
| `plot_surface` / scenes / flatten | Public API | Same knobs on `glass_theme()` |
| Scroll-edge chrome densify | Shared JS / CSS | Shared vendored JS / CSS |
| Default blur / radius | 36 px / `1.5rem` | 36 px / `1.5rem` |
| Default CSS delivery | bslib Sass compilation | Precompiled wheel assets |
| Custom theme knobs | bslib / sass | Optional `[theme]` extra |
| Theme toggle, preset / accent / scene inputs | Public UI + observers | Same helpers and `observe_glass_*()` |
| Flatten for capture | `glass_flatten()` | `glass_flatten()` |
| CSS token catalog / overrides | `glass_css_tokens()`, `glass_token_pack()`, `glass_add_tokens()` | Same names |
| Plot surface input, plot colors, resolved preset | `glass_plot_surface_input()`, `glass_plot_colors()`, `glass_resolved_preset()` | Same names |
| One-call server wiring | `observe_glass()` | `observe_glass()` |
| Progress bars and range sliders | Shared CSS / JS | Shared vendored CSS / JS |

When editing shared JavaScript, update its vendored copy too. When editing SCSS,
run `python scripts/vendor_assets.py` from this directory to rebuild wheel CSS.
The Python CI jobs verify editable and isolated wheel installations.

The editable job also re-runs `vendor_assets.py` and fails if the vendored
`glass.scss`, JavaScript, or `glass-rules-*.css` files differ from what is
committed. If that check fails, run `python python/scripts/vendor_assets.py`
from the repo root and commit the updated files under
`src/shinyglass/static/`. The `theme-*.css` bundles are not compared because
they include Bootstrap from whichever shiny version is installed.

The [gallery](https://ericrayanderson.github.io/shinyglass/gallery/index.html)
contains the same 20 apps in R and Python. Choose Python to compare or
download the original and themed scripts.

## External CSS

For external CSS only, keep the same launcher and pass
`strategy="static"`. The host's Bootstrap and Shiny bindings stay in
place. This option follows the system by default and supports
`preset="light"` or `preset="dark"`. It omits shinyglass scripts,
inline styles, live theme messages and automatic mobile navigation.
Your host and third-party widgets may still need their own scripts.

### Brand colors and design tokens

A hex color works with the base install. For a local PNG logo, install
`shinyglass[logo]` and pass its path to `glass_brand`. Logos stay local.
The ratio is measured against one solid background. Check actual text over
charts, images and floating controls separately.

```python
from shinyglass import glass_brand, glass_export_tokens, glass_import_tokens

colors = glass_brand("#ff9500", background="#ffffff", ratio=4.5)
tokens = {"primary": colors["primary"], "on-primary": colors["on_primary"]}
data = glass_export_tokens(tokens, format="figma")
shared = glass_import_tokens(data)
```

Use `colors["text"]` on the specified background. Apply the original
`colors["primary"]` to the app for responsive light and dark ink.
Both R and Python read the same flat Tokens Studio or plain JSON files.


### Wallpaper

Use `glass_app(app_ui, server, scene="daylight")` for a local clock,
`scene="seasonal"` for northern seasons or `scene="southern"` for southern
seasons. A mesh uses CSS gradients. Its seed leaves the app's random
stream untouched.

```python
from shinyglass import glass_app, glass_wallpaper

mesh = glass_wallpaper(colors=["#007AFF", "#AF52DE", "#30B87A"], seed=17)
app = glass_app(app_ui, server, wallpaper=mesh)
```

A photo can use `glass_wallpaper("./lake.jpg", blur=28, brightness=0.85)`.
Use a public image and check text contrast. Reduced transparency, higher
contrast and flatten mode remove this decoration.
