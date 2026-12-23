# Upgrading an existing app

## Change the launch call

Use your existing UI and server. In `app.R`, change the name of the
function that launches your app. Keep all its arguments, including
bookmarking and launch options.

``` diff
- shinyApp(ui, server)
+ shinyglass::glass_app(ui, server)
```

Run it as usual. The launcher accepts a UI function, so a bookmarked app
can keep creating the page per request. Leave modules, IDs, render
functions and update calls alone. There is no required observer, theme
chooser or IDE.

## Try it before you edit

Open the folder of a trusted Shiny app and run this from the R console.

``` r

shinyglass::glass_preview()
```

The preview changes the launcher in memory for `app.R`. In a split app,
it applies
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
to the page returned by `ui.R` and loads the existing `server.R`. Both
scripts see the same `global.R` bindings, which are local to this
preview. The preview loads `R/` helpers, resolves relative paths from
the app folder and serves `www/` assets. Stop it as you would stop
[`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html). Restart
it to pick up changes. To run another app, pass a folder or file, for
example `shinyglass::glass_preview("reports/app.R", port = 8080)`.

The app still executes its own code and can write data or call services.
For a read-only look at the edit without running any scripts, use
[`shinyglass::glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md).
If the folder has both a single-file and a split app, pass the intended
`app.R` or `ui.R` path to either helper.

## What changes on a phone

With an ordinary top-level
[`sidebarLayout()`](https://rdrr.io/pkg/shiny/man/sidebarLayout.html),
the results appear first and a Controls button opens the existing form
in a sheet. Editing an input has the same effect as editing it on a
desktop. Closing the sheet keeps your changes. If a sidebar contains
instructions that should always be visible, include
`shinyglass::glass_mobile(sidebar = "inline")` in the page. Nested
layouts and browsers without popover support keep the inline form.

In bslib, the sidebar stays attached to its original layout. A
collapsible mobile sidebar opens in a sheet on supported browsers.
Values and plots remain visible behind it. An always-open sidebar stays
in the page. To make the latter collapsible, set the bslib sidebar’s
`open` argument when creating it, for example
`open = list(desktop = "open", mobile = "closed")`. This is optional and
changes the layout in bslib, too.

Tap the handle or focus it and press Enter to switch between heights. A
shorter sheet lets more of the underlying content show through. Choose
Reduce Transparency for a solid surface at either height.

A short navbar moves to the bottom on phones. More complex navigation
with menus and custom links stays with its host. Use
`shinyglass::glass_app(ui, server, mobile = FALSE)` if the app already
provides its own mobile navigation and sidebars.

## When the framework owns the launch

In a split app, return the decorated page at the end of `ui.R`. For an
application package, make this the last line of the UI factory. Apply
the wrapper once at the page boundary, outside the modules.

``` r

shinyglass::glass(ui)
```

If `ui.R` ends directly in a page call, wrap that expression. There is
no need to create a variable named `ui`. With R 4.1 or later, you can
also append `|> shinyglass::glass()` to the closing parenthesis.

``` r

shiny::fluidPage(
  shiny::titlePanel("Inventory"),
  shiny::tableOutput("stock")
) |> shinyglass::glass()
```

Leave `server.R` alone. For an older `shinyUI(...)` wrapper, the
migration helper puts
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
around the page inside `shinyUI`. For example, running
`shinyglass::glass_migrate("ui.R")` on a one-line page proposes this
edit.

``` diff
- shinyUI(fluidPage(titlePanel("Inventory"), tableOutput("stock")))
+ shinyUI(shinyglass::glass(fluidPage(titlePanel("Inventory"), tableOutput("stock"))))
```

The helper recognizes common Shiny, bslib and dashboard constructors, a
final UI function or the name `ui`. It shows both affected lines if the
page spans several lines. For a custom page factory, wrap its result
yourself. A preview can read an older `shinyServer(function(...) {...})`
at the end of `server.R`. Projects that explicitly look for bindings in
`.GlobalEnv` should use their normal launcher to verify the final edit.

If the whole UI is a
[`tagList()`](https://rstudio.github.io/htmltools/reference/tagList.html),
[`div()`](https://rstudio.github.io/htmltools/reference/builder.html),
[`uiOutput()`](https://rdrr.io/pkg/shiny/man/htmlOutput.html),
[`htmlOutput()`](https://rdrr.io/pkg/shiny/man/htmlOutput.html) or
[`htmlTemplate()`](https://rstudio.github.io/htmltools/reference/htmlTemplate.html),
the same migration works. Without a Shiny Bootstrap dependency, the
wrapper adds the overlay automatically. The original framework stays in
place. Put the wrapper on the containing page when these tags are
fragments inside a larger app.

## Keep your bslib theme

The launch call picks up an existing Bootstrap 5 theme. To control the
theme directly, keep the page and launcher and wrap the theme instead.

``` r

brand <- bslib::bs_theme(version = 5, primary = "#006747", base_font = "Georgia")
theme <- shinyglass::glass(brand)
ui <- bslib::page_fluid(theme = theme, bslib::card("Quarterly results"))
```

For a server that replaces a whole theme, use
`session$setCurrentTheme(shinyglass::glass(new_theme))` for each
replacement. Keep the original theme as the basis for new
configurations. An additional wrapper on a decorated object leaves it
unchanged.

## Retain a legacy dashboard

Start with the same launch call for shinydashboard, shinydashboardPlus
or bs4Dash. Glass detects AdminLTE and keeps its Bootstrap and
navigation. Explicit Bootstrap 3 and 4 themes also keep their original
framework. An ordinary
[`fluidPage()`](https://rdrr.io/pkg/shiny/man/fluidPage.html) without a
theme moves to Bootstrap 5. If a legacy plugin or stylesheet depends on
Bootstrap 3, pin the original layout with

``` r

shinyglass::glass_app(ui, server, strategy = "overlay")
```

Check your sidebar toggle, menus, skin colors and fixed panels on a
phone and in both appearances. An overlay can only adapt controls that
the host exposes to the page stylesheet.

## Optional checks for larger apps

``` r

shinyglass::glass_inspect(ui)                      # detected strategy
shinyglass::glass_audit("path/to/app")             # lines to review
shinyglass::glass_migrate("app.R")                 # preview only
shinyglass::glass_migrate("app.R", "preview.R")    # new file
```

The helpers read UTF-8 syntax without executing a script. A directory
audit checks `app.R`, `ui.R`, `server.R` and `global.R` if present. It
cannot infer computed IDs, module namespaces, run-time bindings or
custom CSS behavior. Treat duplicate literal IDs and missing labels as
hints. The migration helper targets one direct top-level launcher in
`app.R` or the final page in `ui.R`. It preserves comments and line
endings. Existing files are never overwritten. Compare the proposed edit
in version control. To roll back, restore the original line or remove
the
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
wrapper.

## Moving from shinyglass 0.6

Version 1.0 keeps the existing R functions and their argument order. If
the app already uses
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
or
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
keep that entry point. A second wrapper is unnecessary. Check the
following defaults after updating.

| Call | In 0.6 | In 1.0 |
|:---|:---|:---|
| [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md) | Light appearance, frosted cards and clear plot panels | System appearance, adaptive materials and opaque plot panels |
| [`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md) | Tahoe wallpaper, visible theme controls and saved choices | Neutral background, controls and persistence off, opaque plot panels |
| [`glass_plot_surface_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_surface_input.md) | Selects clear | Selects opaque |
| Simple top-level tabs and collapsible sidebars | Host layout | Phone tabs and sidebar sheets on supported pages |

To keep the earlier theme, use
`glass_theme(design = "classic", preset = "light")`. To approximate the
previous page defaults, pass these settings to the existing page helper.
Keep any
[`observe_glass()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass.md)
call for the control row.

``` r

ui <- shinyglass::glass_page(
  shiny::plotOutput("trend"),
  design = "classic", scene = "tahoe", preset = "auto",
  controls = TRUE, persist = TRUE, plot_surface = "clear"
)
```

If the app includes a surface selector, give it the same
`selected = "clear"` setting. The browser panel and a plot’s own
background are independent. For the new appearance with your app’s
existing phone navigation, set `mobile = FALSE` on the launcher or
theme. Replace the deprecated `material = "clear"` with
`intensity = 0.12`.

For pinned projects, use Shiny 1.8.0, bslib 0.6.2, htmltools 0.5.7 and
sass 0.4.9 or later. See the [compatibility
table](https://ericrayanderson.github.io/shinyglass/articles/compatibility.md),
[interface
guide](https://ericrayanderson.github.io/shinyglass/articles/interface.md)
and [accessibility
checks](https://ericrayanderson.github.io/shinyglass/articles/accessibility.md).

## Shiny for Python

For a Core app, keep the same server, UI and app options.

``` python
from shinyglass import glass_app

app = glass_app(app_ui, server)
```

Use `glass_audit("app.py")` or `glass_migrate("app.py")` from
`shinyglass` to preview a direct Core launcher. For an Express app,
choose a theme through the page options instead.
