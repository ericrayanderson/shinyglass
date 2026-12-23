# Theming and light/dark

## Start with your app

Change the function that launches your app. Leave the page, inputs,
server, modules and existing bslib theme in place.

``` r

shinyglass::glass_app(ui, server)
```

Open the [theme
designer](https://ericrayanderson.github.io/shinyglass/designer/index.html)
to preview different choices. Choose **Phone** and select **Materials**
in the preview to compare fills over the same landscape. In **Type**,
check the font sizes and card spacing. Try **Use a logo** to derive a
starting color from a local PNG. Check the extracted accent against your
brand. The text colors in the palette meet a 4.5 to 1 contrast target on
the solid backgrounds shown. Test your own content over the actual
background as well.

**Get code** gives you the launch call for R or Python. Keep the
variable names and extra launch arguments from your own app. **Copy
link** shares appearance settings. Your code, files and logo stay local.
The preview uses a sample layout and the package’s browser code. It
cannot inspect an existing app’s theme, styles or server behavior.

In **Import or export**, save a profile to reuse the launch settings.
The CSS and Figma buttons save individual values from the current light
or dark preview. Read either token file with
`glass_import_tokens(file = ...)`. A profile can follow the system. A
token snapshot captures one appearance. The optional design kit includes
a local Figma plugin, two editable SVG screens and light and dark Tokens
Studio files. See the included README for setup instructions.

To let visitors adjust the appearance, set `controls = TRUE`. To save
their choices on this device, add `persist = TRUE`.

``` r

shinyglass::glass_app(ui, server, controls = TRUE, persist = TRUE)
```

For explicit input values in the server, set up the individual controls
or use \[glass_page()\] with \[observe_glass()\]. For a shared theme,
use \[glass_theme()\] or pipe an existing Bootstrap 5 theme into
\[glass()\].

## Share a look

Keep a team default in one place. Set `config` on the launcher or page.
Choosing a profile is optional. With no settings the app follows system
appearance and honors an existing Bootstrap 5 theme.

``` r

glass_profiles()
look <- glass_profile("studio", primary = "#006747")
glass_app(ui, server, config = look)
```

For example, `studio` keeps tables compact, `calm` reduces effects and
gives controls more room, and `forest` pairs a green accent with a soft
backdrop. Use a profile **or** individual settings. Explicit arguments
always win.

``` r

glass_export_profile(look, file = "studio.json")
glass_app(ui, server, config = glass_import_profile(file = "studio.json"),
          density = "comfortable")
```

A Python app can use the same file with
`glass_app(ui, server, config=glass_import_profile(file="studio.json"))`.
Only known appearance options are imported. Store app-specific wallpaper
URLs, persistence choices and extra CSS separately.

## Presets

| `preset`  | Behavior                                 |
|-----------|------------------------------------------|
| `"light"` | Light glass pack                         |
| `"dark"`  | Dark glass pack                          |
| `"auto"`  | Follows `prefers-color-scheme` (default) |

Light and dark surface tokens ship as dual CSS custom-property packs on
`[data-glass-preset]`. Switching preset updates
`document.documentElement.dataset.glassPreset`: no Sass recompile and no
full page reload.

## Runtime updates from the server

``` r

ui <- fluidPage(
  theme = glass_theme(preset = "auto"),
  glass_theme_toggle(selected = "auto"),
  selectInput("accent", "Accent", c(
    Blue = "#007AFF", Purple = "#AF52DE", Orange = "#FF9500"
  ))
)

server <- function(input, output, session) {
  observe_glass_theme_toggle(input, session)
  observeEvent(input$accent, {
    update_glass_theme(session, primary = input$accent)
  }, ignoreInit = TRUE)
}
```

[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)
accepts:

| Argument | Effect |
|----|----|
| `preset` | `"light"` / `"dark"` / `"auto"` |
| `tint` | Content-aware ambient color from plots/images |
| `primary` | Live accent via CSS variables (`--bs-primary`, …) |
| `intensity` | Ultra Clear (`0`) to Tinted (`1`). Default `0.5`. |
| `material` | `"regular"`. `"clear"` is deprecated (maps to intensity `0.12`) |
| `plot_surface` | `"clear"` / `"opaque"` |
| `scene` | Named wallpaper pack ([`glass_scenes()`](https://ericrayanderson.github.io/shinyglass/reference/glass_scenes.md)) |
| `flatten` | Print / capture mode (see \[glass_flatten()\]) |
| `tokens` | Named `--glass-*` overrides (\[glass_css_tokens()\]) |

`primary` updates Bootstrap accent CSS variables so buttons, checked
controls, and other accent surfaces follow without a reload. A few
Sass-baked one-offs may still need a full reload to pick up a new color.

## Theme toggle helper

``` r

ui <- fluidPage(
  theme = glass_theme(preset = "auto"),
  glass_theme_toggle(),           # Light / Dark / Auto buttons
  # ...
)

server <- function(input, output, session) {
  observe_glass_theme_toggle(input, session)
}
```

Buttons call `window.shinyglass.setPreset()` immediately and also fire
Shiny inputs (`glass_toggle_light`, …) so the server can stay in sync.

## Behavior knobs

``` r

glass_theme(
  preset = "auto",
  primary = "#AF52DE",
  blur = 36,
  saturation = 200,
  radius = "1.5rem",
  material = "regular", # "clear" is deprecated; use a low intensity
  plot_surface = "opaque", # or "clear" for a transparent host
  intensity = 0.5,      # 0 Ultra Clear to 1 Tinted (iOS 27 midpoint)
  tint = TRUE,      # sample plot/image colors into glass surfaces
  specular = TRUE,  # static top and bottom highlights (no pointer tilt)
  nav_morph = TRUE, # compact navbar while scrolling down
  refraction = TRUE,
  morph = TRUE,
  press = TRUE,
  scroll_edge = TRUE,
  minimize_tabs = TRUE,
  icon_style = "clear", # or "color" / "all"
  floating_sidebar = FALSE
)
```

`material = "regular"` is the adaptive fill (default).
`material = "clear"` is deprecated. Use a low `intensity` (Ultra Clear
is `0`) when chrome sits over rich media and labels stay bold. Omitting
`intensity` with `material = "clear"` still maps to `0.12` and warns.
What changed in 0.5.0, and how to sit closer to the previous look, is
[`vignette("migrating")`](https://ericrayanderson.github.io/shinyglass/articles/migrating.md).

Reduce Transparency (the OS setting) paints opaque fills and turns
backdrop blur off, including before JavaScript runs. Increase Contrast
and forced colors override the inline glass variables. The in-app slider
does not have to move for those overrides to apply. Reduce Transparency,
Increase Contrast, and forced colors turn refraction off. Reduced motion
turns press springs and tab shrinking off. `morph` still shows the
active pill, without the spring, when motion is reduced.

`refraction = TRUE` is the Chromium squircle lens (index of refraction
about 1.5). Safari and Firefox ignore the displacement map and keep blur
plus tint. `icon_style = "clear"` is the default for bar and button
icons. Light mode uses near-black ink, not pure white, so the glyph
stays above the contrast floor. `floating_sidebar = TRUE` is the opt-in
iPadOS 26 detached sidebar.

The default `plot_surface = "opaque"` keeps charts and tables on a
steady background. The classic design uses `"clear"`, which allows
wallpaper to show through. You can also apply the denser fill using
`.glass-plot-surface-opaque` on a host or ancestor, and
`update_glass_theme(session, plot_surface = "opaque")` /
`window.shinyglass.setPlotSurface("opaque")` switch it live.

## Plot and table surfaces

The adaptive theme places a solid background behind charts and tables.
The classic design keeps its translucent background. Use
`plot_surface = "clear"` or `plot_surface = "opaque"` to set the panel
explicitly. This controls the browser surface around the chart.

The plot helpers have their own `surface` argument. It defaults to
`"clear"`, allowing the panel to show through. Choose `"opaque"` for a
file that will be displayed outside the app. A solid image produced by a
graphics device keeps its own background when the page appearance
changes.

| Output | Clear | Opaque |
|----|----|----|
| ggplot2 ([`theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/theme_glass.md)) | Transparent paper | Solid paper |
| plotly ([`plotly_glass()`](https://ericrayanderson.github.io/shinyglass/reference/plotly_glass.md)) | Transparent paper and plot | Both use the panel color |
| gt ([`gt_theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/gt_theme_glass.md)) | Transparent table | Panel and header fills |
| DT | Translucent host | `--glass-plot-panel` fill |

[`glass_plot_surface_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_surface_input.md)
changes the browser panel. Match its initial selection to the page.
`dt_options_glass(scroll_x = TRUE)` keeps wide tables inside the card.

``` r

ui <- fluidPage(
  theme = glass_theme(plot_surface = "opaque"),
  glass_plot_surface_input(),
  plotOutput("p"),
  DT::DTOutput("tbl")
)
```

## Public CSS tokens

[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)
lists stable `--glass-*` variables, including the refraction cues
`--glass-refract-a`, `--glass-refract-b`, `--glass-refract-brightness`,
and `--glass-refract-contrast`. Those scale with intensity. They are
color and backdrop boosts, not a lens displacement. Override them
without forking SCSS:

``` r

th <- glass_theme(tokens = list(blur = "28px", radius = "1.25rem"))
# or later:
# th <- glass_add_tokens(th, list(`--glass-bg` = "rgba(255,255,255,0.3)"))
```

`glass_token_pack("light")` / `glass_token_pack("dark")` returns the
default values for a pack. Live updates:
`update_glass_theme(session, tokens = list(blur = "40px"))` or
`window.shinyglass.setTokens({ "--glass-blur": "40px" })`.

Use \[glass_intensity_slider()\] for a live Ultra Clear → Tinted
control. It mirrors iOS 27 **Settings → Appearance → Liquid Glass**. The
web cannot read that OS slider, so the in-app control is intentional. It
is the supported way to match the system look from a Shiny app:

``` r

glass_intensity_slider("glass_intensity", value = 0.5)
```

All three JS behaviors default to `TRUE` (same as 0.1.x). They respect
`prefers-reduced-motion: reduce` where relevant. Advanced escape hatch:
`window.__shinyglassDisableTint = true` still disables tint.

## CSS variables (migration from 0.1.x)

**Breaking in 0.2.0:** light/dark surfaces are dual CSS packs, not a
Bootswatch `darkly` rebuild. Prefer CSS custom properties over Sass
`$glass-*` tokens when customizing:

``` css
:root {
  /* shared knobs also set by glass_theme(blur=..., radius=...) */
  --glass-blur: 36px;
  --glass-radius: 1.25rem;
  --bs-primary: #007AFF;       /* also updated by update_glass_theme(primary=) */
  --glass-primary: #007AFF;
}

:root[data-glass-preset="dark"] {
  /* override a dark-pack value if needed */
  --glass-bg: rgba(255, 255, 255, 0.1);
}
```

Apps that overrode Sass-only `$glass-*` tokens should target `--glass-*`
or `[data-glass-preset="dark"]` instead.

## Client helpers

``` js
window.shinyglass.setPreset("dark"); // or "light" / "auto"
window.shinyglass.getPreset();       // resolved "light" | "dark"
window.shinyglass.getMode();         // requested mode incl. "auto"
window.shinyglass.setTint(false);
window.shinyglass.setPrimary("#AF52DE");
window.shinyglass.getPrimary();
window.shinyglass.setPlotSurface("opaque"); // or "clear"
window.shinyglass.getPlotSurface();
window.shinyglass.setScene("aurora");
window.shinyglass.enterFlatten();
window.shinyglass.setTokens({ "--glass-blur": "28px" });
```

## Teal

``` r

options(teal.bs_theme = glass_theme(preset = "auto"))
# then teal::init(...) as usual
```

## Persistence

`glass_theme(persist = TRUE)` (and `glass_page(persist = TRUE)`) writes
preset, intensity, accent, material, plot surface, and scene to
`localStorage` for this app path so a refresh restores the last look.

## Wallpaper scenes

The adaptive design begins on a neutral canvas. A scene adds color
behind the content. Use \[glass_scenes()\] to list the choices or
`update_glass_theme(session, scene = "aurora")` to change one live. For
a scene picker, add \[glass_scene_input()\].

``` r

glass_app(ui, server, scene = "daylight")
```

The local clock controls dawn at 6 am, day at 9 am, sunset at 5 pm, and
night at 8 pm. These are clock boundaries. No location data is used. The
seasonal scenes use the months of March, June, September and December
for changes. Choose `"seasonal"` for the northern hemisphere or
`"southern"` for the southern hemisphere.

``` r

# Generate a three-color mesh locally
mesh <- glass_wallpaper(colors = c("#007AFF", "#AF52DE", "#30B87A"), seed = 17)
glass_app(ui, server, wallpaper = mesh)

# Use a photo from the app's www directory
photo <- glass_wallpaper("./lake.jpg", blur = 28, brightness = 0.85)
glass_app(ui, server, wallpaper = photo)
```

A photo takes priority over scene colors. The wash and opacity limit how
strongly the image appears. Verify the actual foreground against your
images in both appearances, particularly if you change the text color.
Reduced transparency and higher contrast remove the decoration. The
light rendering option reduces photo opacity and skips the large blur.
Do not use blur to hide private information. Browsers receive the image.

## Print / export flatten

Backdrop blur and translucent fills break chromote screenshots,
print-to-PDF, and static HTML. Enter flatten to swap glass fills to the
opaque menu pack and drop `backdrop-filter`:

``` r

glass_flatten(session, TRUE)   # or update_glass_theme(session, flatten = TRUE)
# window.shinyglass.enterFlatten()
# ?glass_flatten=1
```

`@media print` applies the same rules automatically. Call
`glass_flatten(session, FALSE)` or `window.shinyglass.exitFlatten()` to
restore live glass.

## Plots that match the chrome

``` r

output$p <- renderPlot({
  ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg)) +
    ggplot2::geom_point() +
    theme_glass(input = input)
}, bg = "transparent")
```

\[theme_glass()\] is a ggplot2 theme with transparent panels and
light/dark ink. \[plotly_glass()\] and \[gt_theme_glass()\] do the same
for those packages. \[glass_plot_colors()\] returns `ink`, `grid`,
`fill`, and `paper`. Pass `surface = "opaque"` (or
`glass_theme(plot_surface = "opaque")`) when the panel itself should be
a regular fill instead of show-through glass.

## Reduced motion

When the user prefers reduced motion (`prefers-reduced-motion: reduce`):

- Navbar morph transforms are disabled (JS + CSS)
- Pointer specular tracking is skipped
- Content tint sampling is skipped
- Decorative transitions on cards/inputs/nav are removed

The scroll-edge toolbar densify (`body.glass-scroll-edge`) stays on: it
is a contrast treatment for content under floating bars, not a motion
effect. Reduced transparency still forces the Tinted intensity endpoint.

This is automatic and responds to OS preference changes while the app is
open. Reduced-transparency changes also update the surfaces without
changing the requested slider value.

To disable only the idle decorative animation, use
`glass_theme(ambient_motion = FALSE)`. To disable all optional effects,
use:

``` r

glass_theme(tint = FALSE, specular = FALSE, nav_morph = FALSE,
            ambient_motion = FALSE)
```

This retains glass surfaces and blur; it is not a zero-paint-cost mode.

## Multiple intensity controls

Intensity is page-wide. The first explicit slider `value` in each newly
inserted group sets that intensity; peer sliders synchronize visually. A
restricted-range slider displays the nearest endpoint when the global
value is outside its range. Bounds must satisfy `0 <= min < max <= 1`,
`step` must be finite and positive, and an explicit `value` must be
within the slider’s range.

## Active-on-accent contrast

Bootstrap’s `color-contrast()` often picks **black** ink for system blue
`#007AFF`.
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
forces light ink on primary fills so checked checkboxes, radios,
switches, and active pagination retain light ink. White on `#007AFF` is
approximately 4.02:1: it meets the 3:1 large-text threshold, but not the
4.5:1 ordinary-text threshold. Choose and test an appropriate darker
accent when ordinary white labels must meet that threshold. The QA
guide’s `--text-aa` audit checks size-aware text thresholds; translucent
backgrounds, gradients, and focus visibility still need visual review.
