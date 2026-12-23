# Liquid Glass Design Themes for 'shiny' Applications

For a single-file app, replace `shinyApp(ui, server)` with
`shinyglass::glass_app(ui, server)`. Keep the original UI and server. If
a framework launches the app, return `shinyglass::glass(ui)` from the
page factory. Both routes preserve Bootstrap 5 themes and use the system
appearance by default.

## Details

To preview a trusted local app, run
[`glass_preview()`](https://ericrayanderson.github.io/shinyglass/reference/glass_preview.md)
in its folder. For a read-only look at the proposed edit, run
[`glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md).
Both accept a standard `app.R` or a split `ui.R` and `server.R` project.

## A small example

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

No server changes are required. The adaptive design uses glass for
controls and navigation and keeps charts and tables on a steady
background. For a client-side appearance menu, add `controls = TRUE` to
the launcher. Use `persist = TRUE` to remember preferences for this app
path. Both options are off by default.

## Choosing an entry point

|                                  |                                     |
|----------------------------------|-------------------------------------|
| Your app                         | Apply once                          |
| Ends with `shinyApp(ui, server)` | `shinyglass::glass_app(ui, server)` |
| Returns a UI in `ui.R`           | `shinyglass::glass(ui)`             |
| Shares a Bootstrap 5 theme       | `theme <- shinyglass::glass(theme)` |
| Builds a new bslib page          | `theme = shinyglass::glass_theme()` |
| Uses a new fluid page            | `shinyglass::glass_page(...)`       |

For the older row of theme, intensity and accent controls, use
`glass_page(controls = TRUE)`. Keep `observe_glass(input, session)` if
your server uses these inputs. See the migration guide for older
Bootstrap layouts and new defaults.

## Mobile support

On phones, simple navbar tabs move into a floating bottom bar and
collapsible sidebars open in a sheet. Set `mobile = FALSE` to keep your
own navigation. The controls use the original inputs and Shiny bindings.

## Key options

|  |  |  |
|----|----|----|
| Argument | Default | Allowed |
| `preset` | `"auto"` | `"light"`, `"dark"`, `"auto"` |
| `design` | `"adaptive"` | `"adaptive"`, `"classic"`, `"minimal"` |
| `intensity` | `0.5` | From `0` (Ultra Clear) to `1` (Tinted) |
| `primary` | `"#007AFF"` | Hex, RGB or a system color name |
| `material` | `"regular"` | `"regular"` |
| `plot_surface` | `"opaque"` | `"clear"`, `"opaque"` |
| `scene` | `"default"` | `names(glass_scenes())` |
| `persist` | `FALSE` | `TRUE` or `FALSE` |
| `refraction`, `morph`, `press` | `TRUE` | `TRUE` or `FALSE` |
| `scroll_edge`, `minimize_tabs` | `TRUE` | `TRUE` or `FALSE` |
| `icon_style` | `"clear"` | `"clear"`, `"color"`, `"all"` |
| `floating_sidebar` | `FALSE` | `TRUE` or `FALSE` |
| `specular` | `TRUE` | `TRUE` or `FALSE` |
| `pointer_specular`, `nav_pill` | `TRUE` | `TRUE` or `FALSE` |
| `motion` | `TRUE` | `TRUE` or `FALSE` |
| `style` | `"default"` | `"default"`, `"clear"`, `"tinted"` |
| `font` | `"matched"` | `"matched"`, `"system"` |

Use
[`glass_system_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_system_colors.md)
to look up color names. Choose the design when building the page. To
adjust a running app, see
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)
for the settings that can change live. An argument of `NULL` leaves a
setting alone. When the user picks Auto, `input$glass_preset` stays
`"auto"`. Plot ink must use
[`glass_resolved_preset()`](https://ericrayanderson.github.io/shinyglass/reference/glass_resolved_preset.md),
which is `"light"` or `"dark"`.

## Migration

See
[`vignette("migrating")`](https://ericrayanderson.github.io/shinyglass/articles/migrating.md)
for
[`glass_audit()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md)
and
[`glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md).
To keep the earlier design use `design = "classic"` and
`preset = "light"`. Replace `material = "clear"` with
`intensity = 0.12`.

## Pitfalls

- Fixed text colors can become hard to read in dark mode. See
  [`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)
  or try `glass_theme(tokens = list(blur = "28px"))`.

- For transparent plots, pass `bg = "transparent"` to
  [`renderPlot()`](https://rdrr.io/pkg/shiny/man/renderPlot.html), or
  set `plot_surface = "opaque"` when the wallpaper makes the graphic
  hard to read. Color ink with
  [`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md).

- [`observe_glass()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass.md)
  only watches `glass_toggle`, `glass_intensity`, and `glass_accent`. A
  custom id needs the matching `observe_glass_*()` helper.

- For shinyreact, name the theme:
  `glass_page_react(theme = glass_theme())`. An unnamed theme drops the
  CSS. `page_react_html()` has no `theme` argument; pass
  `extra_deps = glass_theme_dependencies()`.

- shinychat: `page_chat(theme = glass_theme())`. bslib `offcanvas()`
  uses the same material.

- Reduced transparency, increased contrast, and forced colors override
  the glass.
  [`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)
  or `?glass_flatten=1` removes blur for screenshots and PDF.

[`vignette("shinyglass")`](https://ericrayanderson.github.io/shinyglass/articles/shinyglass.md)
is this same recipe, installed with the package.

## See also

[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md),
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md),
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md),
[`observe_glass()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass.md),
[`glass_intensity_slider()`](https://ericrayanderson.github.io/shinyglass/reference/glass_intensity_slider.md),
[`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md),
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)

## Author

**Maintainer**: Eric Anderson <eric.ray.anderson@gmail.com> \[copyright
holder\]

Authors:

- Eric Anderson <eric.ray.anderson@gmail.com> \[copyright holder\]

Other contributors:

- The Inter Project Authors (Inter font in inst/fonts/inter, SIL Open
  Font License 1.1) \[contributor, copyright holder\]

## Examples

``` r
inherits(glass_theme(preset = "auto", intensity = 0.5), "bs_theme")
#> [1] TRUE
```
