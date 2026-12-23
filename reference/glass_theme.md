# Liquid Glass theme for 'shiny'

Create a
[`bslib::bs_theme()`](https://rstudio.github.io/bslib/reference/bs_theme.html)
styled with a Liquid Glass look: translucent surfaces, backdrop blur,
soft depth, and system typography. Pass the result to `theme =` on
[`fluidPage()`](https://rdrr.io/pkg/shiny/man/fluidPage.html),
[`navbarPage()`](https://rdrr.io/pkg/shiny/man/navbarPage.html),
[`bslib::page_sidebar()`](https://rstudio.github.io/bslib/reference/page_sidebar.html),
or any other page function that accepts a bslib theme. For a
[shinyreact](https://posit-dev.github.io/shinyreact/r/) client, use
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md)
so the theme is passed as `theme` (an unnamed theme is not enough:
shinyreact would suppress Bootstrap and drop this CSS).

## Usage

``` r
glass_theme(
  preset = c("light", "dark", "auto"),
  primary = "#007AFF",
  blur = 36,
  saturation = 200,
  radius = "1.5rem",
  material = c("regular", "clear"),
  plot_surface = c("clear", "opaque"),
  intensity = 0.5,
  tint = TRUE,
  specular = TRUE,
  nav_morph = TRUE,
  ambient_motion = TRUE,
  persist = FALSE,
  scene = c("default", "tahoe", "dusk", "mesh", "aurora", "harbor", "grove"),
  wallpaper = NULL,
  flatten = FALSE,
  tokens = NULL,
  refraction = TRUE,
  morph = TRUE,
  press = TRUE,
  scroll_edge = TRUE,
  minimize_tabs = TRUE,
  icon_style = c("clear", "color", "all"),
  floating_sidebar = FALSE,
  pointer_specular = TRUE,
  nav_pill = TRUE,
  style = c("default", "clear", "tinted"),
  motion = TRUE,
  font = c("matched", "system"),
  ...,
  .base = NULL,
  design = c("classic", "adaptive", "minimal"),
  controls = FALSE,
  density = c("auto", "compact", "comfortable"),
  performance = c("auto", "full", "light"),
  mobile = design == "adaptive"
)
```

## Arguments

- preset:

  `"light"`, `"dark"`, or `"auto"`. `"auto"` follows
  `prefers-color-scheme` and updates when the OS theme changes.

- primary:

  Accent color for buttons, links, and focus rings. Defaults to system
  blue (`#007AFF`).

- blur:

  Backdrop blur radius in pixels. Default `36` matches the iOS 27
  diffusion-first material.

- saturation:

  Backdrop saturation percentage. Default `200`.

- radius:

  Default border radius for glass surfaces (CSS length). Prefer larger
  concentric radii (default `1.5rem`).

- material:

  `"regular"` (adaptive, most UI). `"clear"` is deprecated and maps to a
  low `intensity` (`0.12`) when `intensity` is omitted, so older apps
  stay clearer than the midpoint. Prefer `intensity`.

- plot_surface:

  `"clear"` (default) keeps plot/table hosts translucent so wallpaper
  shows through. `"opaque"` densifies `.shiny-plot-output`, plotly, gt,
  and DT hosts (~94% panel fill, readable ink) while leaving nav and
  controls on Liquid Glass. Also available as the CSS class
  `.glass-plot-surface-opaque` on a host or ancestor.

- intensity:

  Liquid Glass intensity from `0` (Ultra Clear) to `1` (Tinted),
  matching iOS 27 Settings -\> Appearance -\> Liquid Glass. Default
  `0.5` (Apple's midpoint). The web cannot read the OS slider; use
  [`glass_intensity_slider()`](https://ericrayanderson.github.io/shinyglass/reference/glass_intensity_slider.md)
  for the in-app control. Reduce Transparency and Increase Contrast
  override the painted glass.

- tint:

  Logical. Content-aware ambient tint from plots and images. Default
  `TRUE`.

- specular:

  Top and bottom specular highlights. `FALSE` hides the highlights,
  including the pointer sheen (see `pointer_specular`).

- nav_morph:

  Logical. Compact navbar on scroll down; expand on scroll up. Default
  `TRUE`.

- ambient_motion:

  Logical. Animate the decorative ambient sheen. Default `TRUE`. Set
  `FALSE` to keep static glass surfaces. OS reduced-motion settings take
  priority.

- persist:

  Remember preset, intensity, accent, material, plot surface, and scene
  in `localStorage` for this app path. Default `FALSE` (opt in).
  [`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md)
  turns this on.

- scene:

  Wallpaper scene id from
  [`glass_scenes()`](https://ericrayanderson.github.io/shinyglass/reference/glass_scenes.md)
  (`"default"`, `"tahoe"`, `"dusk"`, `"mesh"`, `"aurora"`, `"harbor"`,
  `"grove"`).

- wallpaper:

  Optional image URL painted as a frosted photo behind the glass (https,
  data URI, or site-relative path). Photos are blurred and washed so
  body ink stays above the contrast floor (see
  [`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)).

- flatten:

  `TRUE` starts in print/export flatten mode (no backdrop blur). See
  [`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md).

- tokens:

  Named list of public CSS token overrides (see
  [`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)
  /
  [`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md)).

- refraction:

  `TRUE` (default) bends the backdrop through a convex squircle lens in
  Chromium (`backdrop-filter: url()` plus an SVG displacement map, index
  of refraction about 1.5). Safari and Firefox keep the blur and tint.
  Reduced transparency, increased contrast, forced colors, and flatten
  mode turn the lens off.

- morph:

  `TRUE` (default) springs an active indicator between items in the same
  group (nav pills, tabs, button groups, the theme toggle) and scales
  menus and popovers out of their trigger. Click targets stay on the
  original controls.

- press:

  `TRUE` (default) scales and slightly rotates glass buttons and nav
  links while pressed, then springs back. Reduced motion skips it.

- scroll_edge:

  `TRUE` (default) lays a uniform toolbar backing and edge fade over
  floating bars while content scrolls underneath.

- minimize_tabs:

  `TRUE` (default) shrinks top and bottom tab bars and nav pills while
  scrolling down, and expands them on scroll up or interaction. Reduced
  motion keeps them full size.

- icon_style:

  `"clear"` (default) paints icons in nav bars, tab bars, and
  non-primary buttons as monochrome glass ink: `#1d1d1f` in light mode
  (a white glyph would fail the contrast floor) and near-white in dark
  mode. `"color"` leaves author colors. `"all"` also restyles icons
  inside cards, still skipping solid accent buttons.

- floating_sidebar:

  `FALSE` (default). `TRUE` detaches bslib and `.glass-sidebar` panels
  into a rounded glass card with margin (iPadOS 26 style). Off by
  default so existing layouts keep their docked sidebar.

- pointer_specular:

  `TRUE` (default) moves the specular highlight to follow the mouse
  while it hovers a glass surface (cards, value boxes, the navbar,
  menus, buttons). Updates are throttled to about 30 frames a second and
  pause while the page is hidden. Touch screens, pens without hover, and
  reduced motion keep the static highlight.

- nav_pill:

  `TRUE` (default) turns the compact navbar into a rounded glass pill on
  wide screens while scrolling down (needs `nav_morph`). It returns to
  full width on scroll up.

- style:

  `"default"`, `"clear"`, or `"tinted"`. Sets the starting `intensity`
  when `intensity` is not given (`"clear"` is `0.12`, `"tinted"` is `1`)
  and marks the page with `data-glass-style`. `"tinted"` is the most
  readable option and passes the contrast audit.

- motion:

  `TRUE` (default). `FALSE` is one switch that turns off all motion
  effects: `ambient_motion`, `morph`, `press`, `nav_morph`,
  `minimize_tabs`, `pointer_specular`, and `nav_pill`.

- font:

  `"matched"` (default) or `"system"`. Apple devices always use the
  system font (SF Pro). `"matched"` adds a bundled, locally served copy
  of Inter (SIL Open Font License) as the next choice, so Windows,
  Linux, and Android get a close match instead of Segoe UI or Roboto.
  Inter is tuned with optical sizing and rounded punctuation. `"system"`
  skips the bundled font.

- ...:

  Additional arguments forwarded to
  [`bslib::bs_theme()`](https://rstudio.github.io/bslib/reference/bs_theme.html).

- .base:

  An existing Bootstrap 5 theme. Prefer
  [`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
  for composition.

- design:

  Use classic glass, adaptive content surfaces or minimal styling.

- controls:

  Add a client-side appearance button. With `persist = TRUE` choices are
  saved per app in the current browser.

- density:

  Component spacing. Auto keeps touch targets comfortable.

- performance:

  Choose automatic, full or light rendering.

- mobile:

  At phone widths, adapt simple navigation and collapsible sidebars.
  Enabled by default with the adaptive design. Set to `FALSE` to retain
  the original layout or use
  [`glass_mobile()`](https://ericrayanderson.github.io/shinyglass/reference/glass_mobile.md)
  to customize it.

## Value

A
[`bslib::bs_theme()`](https://rstudio.github.io/bslib/reference/bs_theme.html)
object suitable for 'shiny' page functions.

## Details

Light and dark surface tokens are compiled into dual CSS custom-property
packs. Switching `preset` at runtime (via
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)
or `preset = "auto"`) updates
`document.documentElement.dataset.glassPreset` without recompiling Sass
or reloading the page. Accent color can also be updated live with
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)
`primary=` (CSS variables).

## See also

[shinyglass](https://ericrayanderson.github.io/shinyglass/reference/shinyglass-package.md),
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md),
[`glass_intensity_slider()`](https://ericrayanderson.github.io/shinyglass/reference/glass_intensity_slider.md),
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)

Other glass themes:
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md),
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
[`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)

## Examples

``` r
theme <- glass_theme()
opaque <- glass_theme(
  plot_surface = "opaque",
  scene = "aurora",
  tokens = list(blur = "28px")
)

if (interactive()) {
  library(shiny)

  ui <- fluidPage(
    theme = glass_theme(preset = "auto"),
    titlePanel("Liquid Glass"),
    glass_theme_toggle(),
    selectInput("color", "Color", c("Blue", "Purple", "Orange")),
    plotOutput("plot")
  )

  server <- function(input, output, session) {
    # Client onclick already switches; keep session in sync:
    observe_glass_theme_toggle(input, session)
  }

  shinyApp(ui, server)
}
```
