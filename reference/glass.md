# Apply glass to an existing Shiny page or bslib theme

Wrap a complete page once, after its layout is constructed. Input IDs,
output bindings and server code stay in place. `glass()` also accepts a
Bootstrap 5 theme (including custom rules and fonts), or a UI factory.
Existing glass objects are returned unchanged. For a fresh
configuration, start from the original page. Use `glass_inspect()`
before migration. To adopt an existing application in place, change the
function name `shinyApp` to
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md)
and keep its original arguments.

## Usage

``` r
glass(
  x,
  ...,
  config = getOption("shinyglass.defaults", list()),
  strategy = c("auto", "theme", "overlay", "static")
)

glass_inspect(x)
```

## Arguments

- x:

  A page, UI function or bslib theme.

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

The decorated object. `glass_inspect()` returns a migration report.

## Examples

``` r
ui <- shiny::fluidPage(shiny::textInput("name", "Name"))
glass_inspect(ui)
#> $bootstrap
#> [1] "3"
#> 
#> $strategy
#> [1] "theme"
#> 
#> $decorated
#> [1] FALSE
#> 
#> $advice
#> [1] "Apply glass() once. Check any Bootstrap 3-specific CSS."
#> 
themed <- glass(ui)
brand <- glass(bslib::bs_theme(version = 5, primary = "#006747"))
```
