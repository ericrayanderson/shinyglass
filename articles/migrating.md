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

For a custom component fragment with no Bootstrap page, apply glass at
the containing page. Use an explicit `strategy = "overlay"` on a custom
HTML shell if you want the host to supply its own stylesheets.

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
hints. The migration helper targets one direct top-level launcher,
including an assignment. It preserves comments and line endings.
Existing files are never overwritten. Compare the preview in version
control and run the copy before adopting it. For a rollback, restore the
original launcher.

## Moving from an earlier shinyglass version

Keep an existing theme or page helper if the app already uses one. For
the familiar frosted-card treatment, set `design = "classic"` and
`preset = "light"` explicitly. For content-led pages, use
`design = "adaptive"` and `preset = "auto"`. Choose `mobile = FALSE` if
you already supply phone navigation. Replace the deprecated
`material = "clear"` argument with `intensity = 0.12`. Read the
[interface
guide](https://ericrayanderson.github.io/shinyglass/articles/interface.md)
for the material hierarchy and the [accessibility
guide](https://ericrayanderson.github.io/shinyglass/articles/accessibility.md)
for verification.

## Shiny for Python

For a Core app, keep the same server, UI and app options.

``` python
from shinyglass import glass_app

app = glass_app(app_ui, server)
```

Use `glass_audit("app.py")` or `glass_migrate("app.py")` from
`shinyglass` to preview a direct Core launcher. For an Express app,
choose a theme through the page options instead.
