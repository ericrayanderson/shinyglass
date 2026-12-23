# shinyglass

<!-- badges: start -->
[![License: GPL-3](https://img.shields.io/badge/License-GPL%20v3-blue.svg)](https://www.r-project.org/Licenses/GPL-3)
[![R-CMD-check](https://github.com/ericrayanderson/shinyglass/actions/workflows/R-CMD-check.yaml/badge.svg)](https://github.com/ericrayanderson/shinyglass/actions/workflows/R-CMD-check.yaml)
[![visual-qa](https://github.com/ericrayanderson/shinyglass/actions/workflows/visual-qa.yaml/badge.svg)](https://github.com/ericrayanderson/shinyglass/actions/workflows/visual-qa.yaml)
<!-- badges: end -->

Give an existing [Shiny](https://shiny.posit.co/) app Liquid Glass navigation and controls.
Change the last line of `app.R` and keep your UI, server, modules and [bslib](https://rstudio.github.io/bslib/) theme.

```diff
- shinyApp(ui, server)
+ shinyglass::glass_app(ui, server)
```

<p align="center">
<img src="man/figures/guide-plain-390-light.png" width="31%" alt="Trail guide in the original Shiny app, with navigation in a menu">
<img src="man/figures/guide-glass-390-light.png" width="31%" alt="The same app with a floating tab bar, light appearance">
<img src="man/figures/guide-glass-390-dark.png" width="31%" alt="The same app following the dark system appearance">
</p>

**Trail guide** runs the same map, form and server in all three screenshots.
[Watch the 45-second walkthrough](https://ericrayanderson.github.io/shinyglass/walkthrough/index.html) ·
[Compare 20 apps and download their source](https://ericrayanderson.github.io/shinyglass/gallery/index.html?app=maps) ·
[Try the browser editor](https://ericrayanderson.github.io/shinyglass/playground/index.html)

## Install

The launcher and preview require **shinyglass 1.0.0 or later**. Install
from GitHub while CRAN carries an earlier version. If your project pins
dependencies, use Shiny 1.8.0 and bslib 0.6.2 or later.

```r
# install.packages("remotes")
remotes::install_github("ericrayanderson/shinyglass")
```

To see the result before editing anything, run this in a trusted app's
folder. It works with a standard `app.R` or a pair of `ui.R` and `server.R` files.

```r
shinyglass::glass_preview()
```

This runs the app with the change in memory. Stop it as usual. To see
only the proposed edit without running any app code, use `shinyglass::glass_migrate()`.

To try Trail guide instead, run the included example.

```r
shinyglass::glass_demo("maps")
```

## Use it in your app

`glass_app()` accepts the arguments you already pass to `shinyApp()`, including
bookmarking and launch options. No package attachment, observer or extra inputs are required.

| Where you start | What to change |
|---|---|
| `app.R` | Replace `shinyApp` with `shinyglass::glass_app`. |
| `ui.R` or a framework | Return `shinyglass::glass(ui)` from your UI file or function. |
| Shared Bootstrap 5 theme | Pipe your existing `bs_theme()` into `shinyglass::glass()`. |
| [Shiny for Python](https://github.com/ericrayanderson/shinyglass/tree/main/python) | Import `from shinyglass import glass_app as App` and keep your `App(...)` call. |

Choose one route. To see the proposed edit without running any app code,
try `shinyglass::glass_migrate("app.R")`. Use `shinyglass::glass_audit(".")`
to check a larger project for common migration issues.

A Bootstrap 5 theme keeps its colors and fonts. Classic Shiny pages without
an explicit theme upgrade to Bootstrap 5. For older plugins that need the
original Bootstrap, use `strategy = "overlay"`. Explicit Bootstrap 3 and 4
themes and supported AdminLTE dashboards use this overlay automatically.
A page built from HTML tags or a template can keep its own styles without
adding Bootstrap.
[Read the migration guide](https://ericrayanderson.github.io/shinyglass/articles/migrating.html).

## What changes

The default design follows the device's appearance. Navigation and controls
float above content. Charts, tables and cards keep a steady background.
On phones, simple top-level tabs move to the bottom and collapsible sidebars
open as sheets. More complex menus stay with the original navigation.

To let people adjust the appearance and remember their choices in this browser,
add two optional arguments.

```r
shinyglass::glass_app(ui, server, controls = TRUE, persist = TRUE)
```

The design follows Apple's [Liquid Glass guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)
within browser capabilities. Supported Chromium browsers can refract the
backdrop. Safari and Firefox use blur, highlights and tint. System settings
for reduced motion, reduced transparency and contrast take priority where
the browser exposes them.

## Plots that follow the app

The launcher keeps existing plots intact. For a plot that redraws when the
visitor changes appearance, the optional
[shinyglassviz package](https://github.com/ericrayanderson/shinyglass/tree/main/extras/shinyglassviz)
provides a replacement for `renderPlot()`. It also saves PNG, PDF and SVG
files with a solid background.

```diff
- output$distance <- renderPlot(plot(cars, pch = 19))
+ output$distance <- shinyglassviz::render_glass_plot(plot(cars, pch = 19))
```

## Explore

- [Theme designer](https://ericrayanderson.github.io/shinyglass/designer/index.html), [interface design](https://ericrayanderson.github.io/shinyglass/articles/interface.html) and [theming](https://ericrayanderson.github.io/shinyglass/articles/theming.html)
- [Starter projects](https://ericrayanderson.github.io/shinyglass/articles/starters.html) and [data displays](https://ericrayanderson.github.io/shinyglass/articles/analytics.html)
- [Compatibility](https://ericrayanderson.github.io/shinyglass/articles/compatibility.html), [accessibility](https://ericrayanderson.github.io/shinyglass/articles/accessibility.html) and [performance](https://ericrayanderson.github.io/shinyglass/articles/performance.html)
- [Browser test results](https://ericrayanderson.github.io/shinyglass/quality/index.html), [reference](https://ericrayanderson.github.io/shinyglass/reference/index.html) and [release notes](https://ericrayanderson.github.io/shinyglass/news/index.html)

To try the 40 optional component helpers with a live Shiny session, run

```r
shiny::runApp(system.file("examples/component-gallery.R", package = "shinyglass"))
```

Hosted examples include [Harbor notes](https://ericrayanderson.shinyapps.io/glass-chat/),
[Basics](https://ericrayanderson.shinyapps.io/glass-demo/),
[Dashboard](https://ericrayanderson.shinyapps.io/glass-dashboard/),
[Inputs](https://ericrayanderson.shinyapps.io/glass-inputs/) and
[Olympic medals](https://ericrayanderson.shinyapps.io/glass-olympics/).
Deployed examples can use an earlier version.
