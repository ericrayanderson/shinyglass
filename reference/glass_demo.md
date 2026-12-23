# Try a starter app or save its source

Call `glass_demo()` for the catalog. Run an app by name or save it to a
new file. Each starter uses standard Shiny and bslib controls. Its plain
version differs by the last line and runs without shinyglass.

## Usage

``` r
glass_demo(name = NULL, plain = FALSE, file = NULL)
```

## Arguments

- name:

  An exact starter name from the catalog or `NULL` for the list.

- plain:

  Use [`shiny::shinyApp()`](https://rdrr.io/pkg/shiny/man/shinyApp.html)
  instead of
  [`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md).

- file:

  An optional new R file, such as `"app.R"`. The parent folder must
  exist. An existing file is never replaced.

## Value

A data frame of examples, a Shiny app object or, when saving the source,
the file path invisibly.

## Details

The examples use illustrative data. The app runs locally in the current
R process and needs bslib 0.6.2 or later. When running inside a
function, pass the result to
[`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html).

## See also

[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md),
[`glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md)

## Examples

``` r
glass_demo()
#>        name       title
#> 1    health    Activity
#> 2 portfolio   Portfolio
#> 3   weather    Forecast
#> 4      maps Trail guide
#>                                                                 description
#> 1                          Set a daily goal and compare a week of movement.
#> 2 Explore a sample portfolio and see how a price change affects allocation.
#> 3            Compare hourly forecasts and switch units across three cities.
#> 4                  Follow an offline route and inspect stops along the way.
if (interactive()) {
  shiny::runApp(glass_demo("weather"))
}
sample_app <- tempfile(fileext = ".R")
glass_demo("health", file = sample_app)
unlink(sample_app)
```
