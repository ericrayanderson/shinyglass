# Startup and rendering performance

## Start with your existing app

Change the launch call to `shinyglass::glass_app(ui, server)`. The
default adaptive design uses a single material for a group of navigation
controls. Reading surfaces such as tables, plots and cards stay quiet. A
regular app loads the runtime, optics and mobile scripts from the
installed package. No JavaScript build step or network service is needed
on the deployment host.

For a dashboard on constrained hardware, try the light renderer.

``` r

shinyglass::glass_app(ui, server, performance = "light", font = "system")
```

The default `performance = "auto"` watches for data saving, low hardware
capacity and repeated slow frames during interaction. It can turn down
effects for the current page. The system font option skips the bundled
typeface. Set `mobile = FALSE` only if you already provide a phone
layout. Image lenses load their renderer on approach. Plain glass
surfaces, ordinary buttons and charts need no image renderer.

## Separate startup from interaction

R uses bslib’s compressed Bootstrap output and Sass cache. For a large
app, create the theme outside the UI function. To shift compilation to
worker startup, warm the same theme that you pass to the page.

``` r

theme <- shinyglass::glass_theme(primary = "#235E59")
invisible(bslib::bs_theme_dependencies(theme))
ui <- bslib::page_fluid(theme = theme, shiny::plotOutput("trend"))
```

The same compiled rules serve dark and light appearances. Client
controls can change intensity and accent without compiling Sass or
reloading the page. Changing a Bootstrap variable or the brand at build
time creates a different stylesheet. Cache keys and paths belong to
bslib. Avoid copying an old stylesheet across Bootstrap upgrades or
between unrelated themes.

The Python wheel ships compiled styles for the default theme. Install
the theme extra if you want to compile a custom Bootstrap theme. Both
packages ship the same compressed scripts alongside their readable
source.

## Measure a real interaction

1.  Record the first request in a fresh process, then a second request
    in that process. Check the browser network panel for duplicate CSS
    or scripts and look for missing local files.
2.  Compare the same input change and plot redraw in plain bslib, the
    adaptive design and light rendering. Use a typical screen size and
    the slowest device you support. Include server computation and
    network time in the interaction measurement.
3.  For large tables, use pages or render only the visible rows. Keep
    blur on the surrounding toolbar. For plots, avoid redrawing data on
    every intensity change.
4.  Repeat a cycle of opening, updating and removing a module. Inspect
    detached nodes and memory after garbage collection. Background the
    tab and confirm the work pauses.

The [benchmark
report](https://github.com/ericrayanderson/shinyglass/tree/main/frontend/benchmarks)
includes raw samples, environment details, and commands to repeat a
comparison. Software rendering in a browser runner cannot predict
battery life or frame rate on a phone.

## Replacing controls

Use Shiny’s built-in UI operations for dynamic inputs. For a custom
JavaScript container, call `Shiny.unbindAll(container)` before removing
its children and `await Shiny.bindAll(container)` after inserting new
ones. The browser runtime releases the document and window listeners of
discarded Shiny Selectize and range slider inputs. Controls that remain
connected, are rebound or are held with `$(element).detach()` keep their
state. Destroy any plugins you create yourself when your module closes.

In one hour of the paired test, 1,520 UI replacements followed the
warmup. The glass app ended with the same number of event listeners as
at warmup. Its JavaScript heap grew by about 2 MB. The plain app added
5,130 listeners and about 25 MB. These observations apply to the
specific plugin versions and interaction sequence in that test. Check
the benchmark report for the raw counts and follow-up tests.
