# Ecosystem compatibility

Start with `shinyglass::glass_app(ui, server)`. For Bootstrap 5 pages,
the theme uses bslib variables and dependencies. For explicit Bootstrap
3 and 4 themes or an AdminLTE dashboard, the launcher adds the shared
control styles and an overlay. The host still owns the grid, navigation,
menus and sidebar. These packages are optional. Run `glass_inspect(ui)`
to see which path will be used.

## Support matrix

| Stack | Status | Notes |
|----|----|----|
| `fluidPage` / `navbarPage` | Supported | Keep either page and change the launch call |
| bslib `page_navbar` / `nav_menu` | Supported | See `chrome-kitchen-sink.R` |
| bslib `page_sidebar` / `layout_sidebar` | Supported | Floating glass sidebar; nested layouts stay in-flow (0.1.1+) |
| bslib cards, value boxes, navsets, accordion | Supported | Tooltip / popover / toast use the glass menu surface |
| DT | Supported | Visible `.page-link` chips (not li-only) |
| reactable | Supported | Avoids double-framing the html-output |
| **gt** | Supported | Table / heading / stripe / summary chrome |
| leaflet | Supported | Map container transparency |
| **plotly** | Good | Glass frame + modebar; set `paper_bgcolor` transparent in R for best dark |
| shinyWidgets (common inputs) | Good | Slider tooltips / noUiSlider chips |
| shinydashboard / **bs4Dash** / **shinydashboardPlus** | Overlay | Retains AdminLTE. Test custom skins, navigation and content plugins |
| teal | Good | Use `options(teal.bs_theme = glass_theme())` |
| **waiter** / shinybusy / loaders | Good | Blurred overlays, not solid white scrims |
| **shinyalert** / SweetAlert2 | Good | Popup uses glass menu surface |
| rhandsontable | Partial | Frame + cell ink; core grid still third-party |
| echarts4r / highcharter / apex | Partial | Host wrapper glass; chart internals set in R |
| Explicit Bootstrap 3 or 4 | Overlay | Retains the host grid and scripts |
| **shinyreact** | Supported | [`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md) loads the React components and `useGlassTheme()` ([`vignette("shinyreact")`](https://ericrayanderson.github.io/shinyglass/articles/shinyreact.md)). `page_react(theme = glass_theme())` gets the CSS without the component module. `page_react_html()` takes [`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md) as `extra_deps`. Do not hard-code panel colors. Shadow roots need `window.shinyglass.adoptShadow()`. |
| **shinychat** | Supported | `page_chat(theme = glass_theme())` and embedded `chat_ui()`. See [`vignette("shinychat")`](https://ericrayanderson.github.io/shinyglass/articles/shinychat.md) and [`vignette("migrating")`](https://ericrayanderson.github.io/shinyglass/articles/migrating.md). |
| bslib [`offcanvas()`](https://rstudio.github.io/bslib/reference/offcanvas.html) | Supported | Glass material, scale from the trigger, scroll edge on the header. Bootstrap still owns the slide. |

### Serving different dashboard stacks

Use one Bootstrap family for a running app. Shiny registers a local
resource path for each dependency name and version across the whole R
process. Two pages can request the same version of Selectize from
different directories, for example when one uses static Bootstrap 3
assets and the other uses a bslib theme. Opening the pages concurrently
can then cause missing scripts and empty inputs even if the selected
option looks right.

If you need both stacks, start the applications in separate R processes.
Light and dark modes, modules and multiple sessions of one app share the
same assets and can stay together. The browser tests exercise the stacks
on independent local servers.

## Layout contract

- Open bslib sidebars **reserve** space in main so content is not buried
  under the floating chrome.
- Nested
  [`layout_sidebar()`](https://rstudio.github.io/bslib/reference/sidebar.html)
  does **not** double-float.
- AdminLTE left sidebars keep fixed AdminLTE geometry; glass is visual
  overlay only.

## Examples

``` r

# overlays: datepicker, notifications, showModal, accordion, navbar menu
shiny::runApp(system.file("examples", "chrome-kitchen-sink.R", package = "shinyglass"))

# plotly + gt (+ waiter if installed)
shiny::runApp(system.file("examples", "plotly-gt-demo.R", package = "shinyglass"))

# Optional AdminLTE examples
shiny::runApp(system.file("examples", "shinydashboard-glass-demo.R", package = "shinyglass"))
shiny::runApp(system.file("examples", "bs4dash-glass-demo.R", package = "shinyglass"))
shiny::runApp(system.file("examples", "shinydashboardPlus-glass-demo.R", package = "shinyglass"))

# React client (requires shinyreact). www/ui.js is the UI.
shiny::runApp(system.file("examples/shinyreact-glass", package = "shinyglass"))
```

Dual-theme contrast audit (optional ecosystem apps skip if packages
missing):

``` r
Rscript inst/scripts/audit-glass-contrast.R --apps=demo,dashboard,inputs,plotly_gt,chrome,chat
```

## Tips

- Prefer bslib page functions when you can. Glass was designed around
  them.
- For plotly dark mode, pass transparent `paper_bgcolor` /
  `plot_bgcolor` in [`layout()`](https://rdrr.io/r/graphics/layout.html)
  (or
  [`plotly_glass()`](https://ericrayanderson.github.io/shinyglass/reference/plotly_glass.md)).
  See `plotly-gt-demo.R`; CSS handles the modebar. Use
  `plot_surface = "opaque"` when the chart itself needs a panel.
- For print / chromote / PDF, call
  [`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)
  or open with `?glass_flatten=1` so backdrop blur does not wash out the
  capture.
- For dark mode in dense AdminLTE apps, re-check value/info box contrast
  after switching preset at runtime.
- `preset = "auto"` is ideal for demos; pin `"light"` or `"dark"` for
  screenshots and tests.
