# Ecosystem compatibility

Start with `shinyglass::glass_app(ui, server)`. For Bootstrap 5 pages,
the theme uses bslib variables and dependencies. For explicit Bootstrap
3 and 4 themes or an AdminLTE dashboard, the launcher adds the shared
control styles and an overlay. The host still owns the grid, navigation,
menus and sidebar. These packages are optional. Run `glass_inspect(ui)`
to see which path will be used.

## Which line changes?

| If your app uses | Edit |
|----|----|
| Shiny, bslib, or an AdminLTE dashboard | Replace the final call with `shinyglass::glass_app(ui, server)`. |
| An existing Bootstrap 5 theme | Pass `theme = shinyglass::glass(my_theme)` to the page. This is an alternative to changing the launcher. |
| golem | In `run_app()`, pass `app = shinyglass::glass_app(app_ui, app_server)` to `with_golem_options()`. Keep the options. |
| Rhino | In `app/main.R`, return `shinyglass::glass(page)` from the top-level UI module. Keep [`rhino::app()`](https://appsilon.github.io/rhino/reference/app.html). |
| teal | After `app <- teal::init(...)`, use `shinyglass::glass_app(app$ui, app$server)`. Existing `options(teal.bs_theme = glass_theme())` apps can keep their launchers. |
| shinychat and QueryChat | Keep the chat UI, provider and server. Use the page launcher or pass `theme = shinyglass::glass_theme()` to `page_chat()`. |
| shinyreact | Use [`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md) for the components. Pass [`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md) as `extra_deps` to `page_react_html()` for styles. Open shadow roots need `window.shinyglass.adoptShadow(root)`. |
| Shiny for Python | Replace `App(ui, server)` with `shinyglass.glass_app(ui, server)`. |

### Versions exercised for 1.0

These are specific configurations tested during development. The matrix
describes the interactions covered. It is not a minimum version list.
Version 1.0 requires Shiny 1.8.0, bslib 0.6.2, htmltools 0.5.7 and sass
0.4.9 or later. This gives the page theme Bootstrap 5.3, responsive
sidebars and color modes. You can keep an explicit Bootstrap 3 or 4
theme in the app. Update the R packages first if your project pins older
versions. CI exercises the oldest supported Shiny and bslib pair as well
as bslib 0.7.0, 0.9.0 and the current release. Python has a separate
installed-wheel test using two independent sessions. The R browser
reports include the installed package versions.

| Host | Version | Path | Exercise |
|:---|:---|:---|:---|
| shiny | 1.16.1 | glass_app | fluidPage and navbarPage with dynamic inputs |
| bslib | 0.12.0 | glass_app | Navigation and sidebar layouts with live theme changes |
| shinydashboard | 0.7.3 | Automatic overlay | Native sidebar and modal |
| shinydashboardPlus | 2.0.6 | Automatic overlay | Native sidebar and modal |
| bs4Dash | 2.3.5 | Automatic overlay | Sidebar and host dark mode |
| shinyWidgets | 0.9.2 | Existing UI | Picker and drop menu |
| shinyjs | 2.1.1 | Existing UI | Hide and show controls |
| shinyFeedback | 0.4.0 | Existing UI | Add and remove a validation description |
| shinycssloaders | 1.1.0 | Existing UI | Plot redraw inside spinner |
| shinybusy | 0.4.0 | Existing UI | Cancel or finish a modal task |
| waiter | 0.2.5.1 | Existing UI | Blocking overlay and dismissal |
| shinychat | 0.5.1 | Page or embedded | Streaming and history |
| querychat | 0.4.2 | glass_app | Local DuckDB filters and table updates |
| teal | 1.2.1 | glass_app | Switch datasets with an active filter |
| golem | 1.0.1 | glass_app | Launch options and reactive selection |
| rhino | 1.12.0 | glass on the page | Box module and namespaced inputs |
| shinyreact | 0.1.0 | glass_page_react | Dynamic outputs and open shadow root |
| DT | 0.34.0 | Existing UI | Filter a table under Bootstrap 5 |
| reactable | 0.4.5 | Existing UI | Render an interactive table |
| plotly | 4.10.4 | Existing UI | Chart and toolbar |
| leaflet | 2.2.3 | Existing UI | Map controls |
| echarts4r | 0.6.0 | Existing UI | Canvas host |
| quarto | 1.5.1 | Format extension | Render an HTML report and dashboard |
| shinylive | 0.6.0 | Local CSS | WebR execution and reactive tree selection |

A chart’s own drawing surface and exported files are under the chart
library’s control. See the analytics article for R helpers. For
rhandsontable, highcharter and apexcharts, plan to set grid cells or
chart colors in the widget. Check custom SweetAlert2 dialogs, extra
AdminLTE plugins, private CSS, and closed shadow roots in your own app.
If a Linux distribution omits a DT Bootstrap 5 stylesheet, install a
complete DT build and check the Network panel for missing files.

### Restricted hosts and static pages

The default launcher adds glass behavior without server observers. If
your host cannot compile a second theme or run an additional script, use
the external CSS path in R or Python.

``` r

shinyglass::glass_app(ui, server, strategy = "static")
```

``` python
app = shinyglass.glass_app(ui, server, strategy="static")
```

The stylesheet follows the system appearance. Pin `preset` to `"light"`
or `"dark"` if needed. Native controls, materials, focus, increased
contrast and print styles are included. Shiny, the host theme, bslib and
widgets still have their own scripts and styling requirements. This
choice does not make all of Shiny compatible with a strict Content
Security Policy. Keep the default launcher for server theme messages,
automatic phone navigation, glass refraction and live preferences.

#### Quarto

Run `quarto add ericrayanderson/shinyglass` in a Quarto project. Set
`format: shinyglass-html` for a report or `format: shinyglass-dashboard`
for a dashboard. Both use an external stylesheet. The examples in [the
Quarto
folder](https://github.com/ericrayanderson/shinyglass/tree/main/inst/examples/quarto)
also use a local brand file. The extension was tested with Quarto
1.11.10. You can also link `web/glass.css` after the host CSS in a plain
HTML document.

#### Shinylive and WebR

The orchard example uses a local stylesheet and Shiny. It needs no
shinyglass installation in the browser. The example was exercised with
shinylive 0.6.0 and web assets 0.11.2.

``` r

app <- system.file("examples", "shinylive-glass", package = "shinyglass")
shinylive::export(app, "orchard-site")
httpuv::runStaticServer("orchard-site")
```

Open the local address in the browser. Append
`?_shinylive-mode=editor-viewer` to try editing the example side by side
with its output. Shinylive needs a service worker, so serve the export
over HTTPS or localhost. For your own project copy `www/glass.css` into
the app and include this page element.

``` r

tags$head(tags$link(rel = "stylesheet", href = "glass.css"))
```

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
- Nested `layout_sidebar()` does **not** double-float.
- AdminLTE left sidebars keep fixed AdminLTE geometry; glass is visual
  overlay only.

## Installed starters

Install the optional packages for your host, then run a starter from the
installed shinyglass package. No checkout or working directory change is
required. Copy the directory or file before editing it.

``` r

example <- function(name) {
  shiny::runApp(system.file("examples", name, package = "shinyglass", mustWork = TRUE))
}
example("golem-glass")         # golem
example("rhino-glass")         # rhino and box
example("teal-glass-demo.R")   # teal
example("feedback-glass.R")    # shinyFeedback, shinybusy, shinycssloaders
example("querychat-demo.R")    # querychat, duckdb, DT, shinychat
```

The QueryChat starter runs fixed local queries. To enable chat, set
`SHINYGLASS_QUERYCHAT_MODEL` to an ellmer provider and model and
configure that provider’s credentials. Enabling a remote provider may
send data to it.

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

From a checkout, run the dual-theme contrast audit for installed
applications.

``` sh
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
