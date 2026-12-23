# Launch an existing Shiny app with glass

Replace `shinyApp` with `shinyglass::glass_app` in the last line of an
app. The UI can be a page or a function. All six positional arguments
have the same meaning as in
[`shiny::shinyApp()`](https://rdrr.io/pkg/shiny/man/shinyApp.html).
Existing IDs, server logic, launch options and bookmarking are passed
through. No glass observer, new input, or package attachment is
required.

## Usage

``` r
glass_app(
  ui,
  server,
  onStart = NULL,
  options = list(),
  uiPattern = "/",
  enableBookmarking = NULL,
  ...,
  config = getOption("shinyglass.defaults", list()),
  strategy = c("auto", "theme", "overlay", "static")
)
```

## Arguments

- ui:

  A Shiny page or a UI function taking an HTTP request.

- server:

  The original Shiny server function.

- onStart:

  An optional startup function.

- options:

  Named launch options for
  [`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html).

- uiPattern:

  A regular expression matching request paths for this UI.

- enableBookmarking:

  The app's bookmark store (URL, server or disabled). Keep the default
  to honor the current Shiny setting.

- ...:

  Named arguments to
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).
  Explicit settings take precedence over application defaults and the
  original primary color.

- config:

  Named defaults. Set `options(shinyglass.defaults = list(...))` at
  application startup or supply a list inside a per-session UI function.

- strategy:

  `auto` preserves explicit older Bootstrap themes and AdminLTE pages
  via a CSS overlay. A custom UI built from tags or a template also uses
  this overlay if there is no Shiny Bootstrap dependency. `theme`
  installs a Bootstrap 5 theme. `overlay` keeps the host framework and
  its layout in place. `static` adds an external stylesheet only, with
  no shinyglass script, inline style or Sass compilation. This path
  accepts a page and `preset` ("auto", "light" or "dark"). The host app
  still has its own dependencies.

## Value

A Shiny app object.

## Details

If a framework starts the app for you, apply
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
to the page at its return point instead. Do not combine both routes.

## Examples

``` r
ui <- shiny::fluidPage(shiny::numericInput("n", "Count", 1))
server <- function(input, output, session) {}
app <- glass_app(ui, server)
```
