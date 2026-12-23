# Using shinyglass

For a single-file app, replace `shinyApp(ui, server)` with
`shinyglass::glass_app(ui, server)`. Keep the original UI and server. If
a framework launches the app, return `shinyglass::glass(ui)` from the
page factory. Both routes preserve Bootstrap 5 themes and use the system
appearance by default.

To try a trusted app before editing it, run
[`shinyglass::glass_preview()`](https://ericrayanderson.github.io/shinyglass/reference/glass_preview.md)
in its folder. This works for a standard `app.R` or separate `ui.R` and
`server.R` files. To see just the proposed edit, use
[`shinyglass::glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md).
The [migration
guide](https://ericrayanderson.github.io/shinyglass/articles/migrating.md)
covers split apps and custom launchers.

### A small example

``` r

library(shiny)

ui <- fluidPage(
  titlePanel("Observations"),
  sliderInput("n", "Rows to show", 1, 10, 5),
  tableOutput("rows")
)
server <- function(input, output, session) {
  output$rows <- renderTable(head(iris, input$n))
}
shinyglass::glass_app(ui, server)
```

No server changes are required. The adaptive design uses glass for
controls and navigation and keeps charts and tables on a steady
background. For a client-side appearance menu, add `controls = TRUE` to
the launcher. Use `persist = TRUE` to remember preferences for this app
path. Both options are off by default.

### Choosing an entry point

| Your app                         | Apply once                          |
|----------------------------------|-------------------------------------|
| Ends with `shinyApp(ui, server)` | `shinyglass::glass_app(ui, server)` |
| Returns a UI in `ui.R`           | `shinyglass::glass(ui)`             |
| Shares a Bootstrap 5 theme       | `theme <- shinyglass::glass(theme)` |
| Builds a new bslib page          | `theme = shinyglass::glass_theme()` |
| Uses a new fluid page            | `shinyglass::glass_page(...)`       |

For the older row of theme, intensity and accent controls, use
`glass_page(controls = TRUE)`. Keep `observe_glass(input, session)` if
your server uses these inputs. See the migration guide for older
Bootstrap layouts and new defaults.

### Mobile support

On phones, simple navbar tabs move into a floating bottom bar and
collapsible sidebars open in a sheet. Set `mobile = FALSE` to keep your
own navigation. The controls use the original inputs and Shiny bindings.

## Key options

| Argument | Default | Allowed |
|----|----|----|
| `preset` | `"auto"` | `"light"`, `"dark"`, `"auto"` |
| `intensity` | `0.5` | `0` to `1` |
| `primary` | `"#007AFF"` | hex, [`rgb()`](https://rdrr.io/r/grDevices/rgb.html), or a name from [`glass_system_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_system_colors.md) |
| `plot_surface` | `"opaque"` | `"clear"`, `"opaque"` |
| `scene` | `"default"` | `names(glass_scenes())` |
| `persist` | `FALSE` | `TRUE` or `FALSE` |
| `icon_style` | `"clear"` | `"clear"`, `"color"`, `"all"` |
| `floating_sidebar` | `FALSE` | `TRUE` or `FALSE` |
| `refraction`, `morph`, `press`, `scroll_edge`, `minimize_tabs` | `TRUE` | `TRUE` or `FALSE` |

`update_glass_theme(session, ...)` changes these in a running app. Leave
an argument `NULL` to keep the current value. Under Auto, color plots
with `glass_resolved_preset(input)`, not the string `"auto"`.

## Upgrading an existing app

See [the migration
guide](https://ericrayanderson.github.io/shinyglass/articles/migrating.md)
for single-file apps, framework launchers, existing themes and
dashboards. Start with `shinyglass::glass_app(ui, server)`.

## Plots, chat, and React

Transparent plots need `bg = "transparent"` and ink from
`glass_plot_colors(input = input)`. When a chart is hard to read on the
wallpaper, set `plot_surface = "opaque"`, or add
[`glass_plot_surface_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_surface_input.md)
and
[`observe_glass_plot_surface()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_plot_surface.md).
ggplot2, plotly, gt, and DT helpers are
[`theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/theme_glass.md),
[`plotly_glass()`](https://ericrayanderson.github.io/shinyglass/reference/plotly_glass.md),
[`gt_theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/gt_theme_glass.md),
and
[`dt_options_glass()`](https://ericrayanderson.github.io/shinyglass/reference/dt_options_glass.md).

shinychat: `page_chat(theme = glass_theme())`. A sources panel can be
[`bslib::offcanvas()`](https://rstudio.github.io/bslib/reference/offcanvas.html).

shinyreact: the theme argument must be named, or the compiled CSS is
dropped.

``` r

ui <- glass_page_react(theme = glass_theme(preset = "auto"))
```

[`shinyreact::page_react_html()`](https://posit-dev.github.io/shinyreact/r/reference/page_react_html.html)
has no `theme` argument. Pass `extra_deps = glass_theme_dependencies()`.
Build the client from `window.shinyglass` (`GlassPage`, `GlassCard`,
`GlassButton`, `GlassIntensitySlider`, `useGlassTheme`). Do not bundle a
second React.

## Pitfalls and fixes

| What you see | Fix |
|----|----|
| Cards or text ignore the glass colors | Remove app CSS that sets those colors. Use [`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md) or `glass_theme(tokens = list(blur = "28px"))`. |
| The plot is a solid rectangle, or the series disappears on the wallpaper | `renderPlot(..., bg = "transparent")` and [`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md). Or `plot_surface = "opaque"`. |
| R cannot find `glass_app` or `glass_preview` | Check `packageVersion("shinyglass")`. Both functions require 1.0 or the development build. Restart R after updating. |
| The Appearance button is missing | Set `controls = TRUE` in [`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md) or [`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md). The menu works in the browser without a server observer. |
| A separately added theme toggle, intensity slider or accent picker does nothing | Call `observe_glass(input, session)` for the standard IDs. Custom IDs need the matching `observe_glass_*()` helper. |
| My phone still has a menu | A top-level dropdown or a custom navigation link keeps the original bar. Check `mobile` too. |
| The preview found no launcher | For split apps and framework launchers, wrap the UI return value with [`shinyglass::glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md). |
| Plot colors stay on one mode while Auto is selected | Use `glass_resolved_preset(input)`, which is `"light"` or `"dark"`. |
| Warning about `material = "clear"` | Delete `material`. Pass `intensity` from `0` to `1`. Use `0.12` for the old clear look. |
| shinyreact page has no glass CSS | Pass `theme = glass_theme()` by name. |
| Blur makes a screenshot or PDF muddy | `glass_flatten(session, TRUE)` or open the app with `?glass_flatten=1`. |
| The glass is solid even though intensity is low | The OS setting for reduced transparency, increased contrast, or forced colors is on. That override is intentional. |
