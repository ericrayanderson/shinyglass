# shinyglass

Add Liquid Glass to an existing [Shiny](https://shiny.posit.co/) app by
changing its last line. Keep your UI, server, modules and
[bslib](https://rstudio.github.io/bslib/) theme.

``` diff
- shinyApp(ui, server)
+ shinyglass::glass_app(ui, server)
```

The development version uses adaptive navigation and controls, follows
the system appearance, and keeps data surfaces readable. No
[`library(shinyglass)`](https://ericrayanderson.github.io/shinyglass/)
or observer is needed.

[Documentation](https://ericrayanderson.github.io/shinyglass/) ·
[Theming
guide](https://ericrayanderson.github.io/shinyglass/articles/theming.html)
· [Release
notes](https://ericrayanderson.github.io/shinyglass/news/index.html)

![A bslib dashboard with the shinyglass theme in light mode: glass
sidebar, value boxes, a plot card, and a data
table](reference/figures/bslib-dashboard.png)

## Install

CRAN **0.6.0**:

``` r

install.packages("shinyglass")
```

Development builds (GitHub):

``` r

# install.packages("remotes")
remotes::install_github("ericrayanderson/shinyglass")
```

## Apply glass in one line

If a framework launches your app, decorate the completed page where you
return it.

``` r

ui <- shinyglass::glass(ui)
```

Existing Bootstrap 5 themes keep their branding. You can also compose a
theme directly.

``` r

theme <- bslib::bs_theme(version = 5, primary = "#006747", base_font = "Georgia") |>
  shinyglass::glass()
```

For a new page, the same launcher works. For the original design, use
`theme = shinyglass::glass_theme(preset = "auto")` at page creation. The
[migration
guide](https://ericrayanderson.github.io/shinyglass/articles/migrating.html)
covers dashboards, split apps and optional checks. Use
`shinyglass::glass_migrate("app.R")` to preview the change without
running or editing the app. Classic pages without a theme move to
Bootstrap 5. Check older CSS and plugins, or use
`glass(ui, strategy = "overlay")` for a lighter visual treatment that
keeps the host Bootstrap. Explicit Bootstrap 3 and 4 themes use this
overlay automatically. A second call leaves an already decorated page
unchanged.

## Mobile support

The same app works on desktop and phone with no extra code. Controls are
sized for touch, sidebars and popovers open and close as expected on a
phone, and pages do not scroll sideways. On a desktop, each live demo
has a Phone view button that shows it in a phone-sized frame.

![Harbor notes chat on a desktop browser, light
mode](reference/figures/harbor-notes.png)![The same Harbor notes app in
a phone-sized frame](reference/figures/phone-frame-harbor.png)

*Harbor notes on desktop and on a phone, from the same code.*

## Optional appearance controls

To let visitors switch appearance locally, add `controls = TRUE` to
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md).
Use `persist = TRUE` to remember their choices in the browser.

``` r

shinyglass::glass_app(ui, server, controls = TRUE, persist = TRUE)
```

If a plot needs to react to explicit Shiny inputs, these helpers also
work with the original page API.

``` r

library(shiny)
library(shinyglass)

ui <- glass_page(
  title = "Hello, glass",
  persist = TRUE,
  scene = "tahoe",
  sliderInput("n", "Bars", 5, 30, 15),
  plotOutput("plot")
)

server <- function(input, output, session) {
  observe_glass(input, session)
  output$plot <- renderPlot({
    pal <- glass_plot_colors(input = input)
    barplot(seq_len(input$n), col = pal$fill, border = NA, col.axis = pal$ink)
  }, bg = "transparent")
}

shinyApp(ui, server)
```

[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md)
includes Light / Dark / Auto, the intensity slider, and accent wells.
`persist = TRUE` (the default for
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md))
remembers those choices between visits.

## Quick recipe

On an existing bslib page, pass
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
as `theme` and observe the controls:

``` r

library(shiny)
library(bslib)
library(shinyglass)

ui <- page_sidebar(
  title = "Existing app",
  theme = glass_theme(preset = "auto", intensity = 0.5),
  sidebar = sidebar(
    glass_theme_toggle(),
    glass_intensity_slider()
  ),
  "Main column"
)

server <- function(input, output, session) {
  observe_glass(input, session)
}

shinyApp(ui, server)
```

Intensity runs from `0` (Ultra Clear) to `1` (Tinted). The default is
`0.5`. Do not pass `material = "clear"`; that argument is deprecated.

The installed package has the full recipe (options, the 0.5.0 migration,
and pitfalls):
[`?shinyglass`](https://ericrayanderson.github.io/shinyglass/reference/shinyglass-package.md)
and
[`vignette("shinyglass")`](https://ericrayanderson.github.io/shinyglass/articles/shinyglass.md).

## Theming

The intensity slider mirrors iOS 27 **Settings → Appearance → Liquid
Glass** (continuous Ultra Clear → Tinted). The default is `0.5`, Apple’s
midpoint. Browsers cannot read that OS slider, so the in-app control is
the supported way to match the look. Reduce Transparency paints solid
fills with no backdrop blur. Increase Contrast and forced colors
override the glass variables.

Defaults also follow iOS 27 as far as a browser can. Chromium refracts
the backdrop through a squircle lens. Safari and Firefox keep blur and
tint. Active pills and tabs spring into each other, buttons press with a
short spring, and floating bars pick up a scroll-edge fade. Tab bars
shrink while you scroll down, and on desktop dashboards the top bar
shrinks into a centred pill. Specular highlights follow the mouse over
cards, bars and buttons (`pointer_specular = FALSE` keeps them static).
Pick the iOS 27 look with `style = "clear"` or `style = "tinted"`, and
turn every motion effect off with `motion = FALSE`. Icons in bars and
non-primary buttons are monochrome clear glass (`icon_style = "clear"`).
Pass `icon_style = "color"` to keep author colors. The detached sidebar
is opt-in: `floating_sidebar = TRUE`.

Dense charts and tables can opt into a regular panel with
`glass_theme(plot_surface = "opaque")` while nav and controls stay on
glass. The default `"clear"` look still shows the wallpaper through plot
hosts. Use
[`glass_plot_surface_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_surface_input.md)
to toggle live (ggplot / plotly / gt / DT).

Named wallpaper scenes (`tahoe`, `dusk`, `mesh`, `aurora`, `harbor`,
`grove`) and optional `wallpaper=` photos stay behind a blur + wash so
text meets the contrast floor. For chromote, PDF, or screenshots, call
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)
or open the app with `?glass_flatten=1`.

Text uses the system font on Apple devices. Elsewhere shinyglass serves
a bundled copy of Inter, tuned toward SF Pro, from the app itself with
no CDN. Inter is licensed under the SIL Open Font License 1.1 (see
`inst/fonts/inter/OFL.txt`). Pass `font = "system"` to use the platform
font instead.

Power users can read
[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)
and override `--glass-*` variables with
`glass_theme(tokens = list(blur = "28px"))` without forking SCSS.

![Glass intensity changing from clear to
tinted](https://raw.githubusercontent.com/ericrayanderson/shinyglass/main/man/figures/intensity-slider.gif)

## Live demos

Apps may take a moment to wake up.

| Demo | Explore |
|----|----|
| [Harbor notes](https://ericrayanderson.shinyapps.io/glass-chat/) | Flagship chat on Liquid Glass |
| [Basics](https://ericrayanderson.shinyapps.io/glass-demo/) | Theme switching and core controls |
| [Dashboard](https://ericrayanderson.shinyapps.io/glass-dashboard/) | Cards, plots, and tables |
| [Inputs](https://ericrayanderson.shinyapps.io/glass-inputs/) | Shiny input controls |
| [Olympic medals](https://ericrayanderson.shinyapps.io/glass-olympics/) | A complete dashboard |

These five are the hosted set. plotly + gt stays a local example in
`inst/examples/plotly-gt-demo.R`.

![Harbor notes chat on Liquid Glass, light
mode](reference/figures/harbor-notes.png)![Harbor notes chat on Liquid
Glass, dark mode](reference/figures/harbor-notes-dark.png)

Harbor notes is the flagship demo: a shinychat window on the dusk
wallpaper, with a floating composer, a scripted reply (thinking, a
citation, and a tide-table tool card), and an offcanvas sources panel.
[Open Harbor notes](https://ericrayanderson.shinyapps.io/glass-chat/).
The hosted app answers with Gemini Flash and falls back to a local
script if the API errors. The same app is in
`inst/examples/shinychat-glass`.

## Compatibility

Built for Bootstrap 5 and bslib. See
[compatibility](https://ericrayanderson.github.io/shinyglass/articles/compatibility.html)
for supported widgets and older layouts.

More:
[examples](https://github.com/ericrayanderson/shinyglass/tree/main/inst/examples)
· [experimental Python
package](https://github.com/ericrayanderson/shinyglass/tree/main/python)
·
[testing](https://github.com/ericrayanderson/shinyglass/blob/main/inst/scripts/VISUAL-QA.md)
·
[deployment](https://github.com/ericrayanderson/shinyglass/tree/main/inst/scripts)

## Choose a material hierarchy

The development version keeps
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
on the classic design. `glass(ui)` starts in adaptive mode with OS color
mode, opaque chart panels and quiet content cards. Minimal mode removes
background effects. To add an appearance dialog and save preferences
locally for this app, use

``` r

ui <- shinyglass::glass(ui, controls = TRUE, persist = TRUE)
```

Keyboard users can press Escape to dismiss the dialog. OS accessibility
preferences take precedence. For a single group try
`glass_surface(..., material = "solid")`. For low-powered devices use
`performance = "light"`. Call
`update_glass_theme(session, design = "minimal")` to change the design
during a session.

## Explore the components

Run the searchable gallery in R to try navigation, sheets, commands,
inputs, analytical displays, and feedback with a real Shiny session.

``` r

shiny::runApp(system.file("examples/component-gallery.R", package = "shinyglass"))
```

The same 40 component helpers are available in Python. Use
[`glass_segmented_control()`](https://ericrayanderson.github.io/shinyglass/reference/glass_toolbar.md)
like a radio input,
[`glass_filter_chips()`](https://ericrayanderson.github.io/shinyglass/reference/glass_switch.md)
like a checkbox group, and
[`glass_confirmation_dialog()`](https://ericrayanderson.github.io/shinyglass/reference/glass_sheet.md)
like an action button. For analytical dashboards, see the [benchmark
results](https://ericrayanderson.github.io/shinyglass/frontend/benchmarks/README.md).
