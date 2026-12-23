# Update glass theme options in a running app

Send a message to the browser to change the Liquid Glass preset, accent
color, intensity, or content-tint behavior without reloading the page.
Requires a page that used
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
(so `shiny-glass.js` is loaded).

## Usage

``` r
update_glass_theme(
  session,
  preset = NULL,
  tint = NULL,
  primary = NULL,
  intensity = NULL,
  material = NULL,
  plot_surface = NULL,
  ambient_motion = NULL,
  scene = NULL,
  flatten = NULL,
  tokens = NULL,
  refraction = NULL,
  morph = NULL,
  press = NULL,
  scroll_edge = NULL,
  minimize_tabs = NULL,
  icon_style = NULL,
  floating_sidebar = NULL,
  pointer_specular = NULL,
  nav_pill = NULL,
  style = NULL,
  motion = NULL,
  design = NULL,
  density = NULL,
  performance = NULL,
  specular = NULL,
  nav_morph = NULL,
  contrast = NULL,
  transparency = NULL,
  text_size = NULL
)
```

## Arguments

- session:

  A Shiny session object (usually the `session` argument of the server
  function).

- preset:

  Optional. `"light"`, `"dark"`, or `"auto"`.

- tint:

  Optional logical. Enable or disable content-aware ambient tint.

- primary:

  Optional accent color (hex like `"#AF52DE"` or
  [`rgb()`](https://rdrr.io/r/grDevices/rgb.html)).

- intensity:

  Optional numeric in \\\[0, 1\]\\: Ultra Clear (`0`) to Tinted (`1`).

- material:

  Optional `"regular"` or `"clear"`. `"clear"` is deprecated; when
  `intensity` is omitted it is sent as intensity `0.12`.

- plot_surface:

  Optional `"clear"` or `"opaque"`.

- ambient_motion:

  Optional logical.

- scene:

  Optional scene id from
  [`glass_scenes()`](https://ericrayanderson.github.io/shinyglass/reference/glass_scenes.md).

- flatten:

  Optional logical. See
  [`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md).

- tokens:

  Optional named list of CSS token overrides (see
  [`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md)).
  Applied live via CSS variables.

- refraction, morph, press, scroll_edge, minimize_tabs,
  floating_sidebar:

  Optional logicals. See
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

- icon_style:

  Optional `"clear"`, `"color"`, or `"all"`.

- pointer_specular, nav_pill, motion:

  Optional logicals. See
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

- style:

  Optional `"default"`, `"clear"`, or `"tinted"`. Also sets intensity
  when `intensity` is not given.

- design, density, performance:

  Optional display settings as in
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

- specular, nav_morph:

  Optional logicals for highlights and compact navigation. See
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

- contrast:

  Increase contrast with `"more"` or follow `"system"`.

- transparency:

  Choose `"reduce"` or `"system"`. System accessibility settings still
  take priority.

- text_size:

  Reading size, one of `"system"`, `"large"`, or `"larger"`.

## Value

`session`, invisibly.

## Details

`primary` updates CSS variables (`--bs-primary`, `--bs-primary-rgb`,
`--glass-primary`) so buttons, checks, and other accent surfaces follow
the new color. Sass-baked one-off colors may not all switch until a full
reload. `intensity` updates fill/blur along the Ultra Clear to Tinted
spectrum (see
[`glass_intensity_slider()`](https://ericrayanderson.github.io/shinyglass/reference/glass_intensity_slider.md)).

## See also

[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md),
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md),
[`observe_glass()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass.md)

Other glass themes:
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md),
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md),
[`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md)

## Examples

``` r
if (interactive()) {
  library(shiny)
  library(shinyglass)

  ui <- fluidPage(
    theme = glass_theme(),
    glass_theme_toggle(),
    selectInput("accent", "Accent", c("#007AFF", "#AF52DE", "#FF9500"))
  )

  server <- function(input, output, session) {
    observe_glass_theme_toggle(input, session)
    observeEvent(input$accent, {
      update_glass_theme(session, primary = input$accent)
    }, ignoreInit = TRUE)
  }

  shinyApp(ui, server)
}
```
