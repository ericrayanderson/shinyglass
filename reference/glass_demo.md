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
#>               name           title
#> 1           health        Activity
#> 2        portfolio       Portfolio
#> 3          weather        Forecast
#> 4             maps     Trail guide
#> 5        executive Business review
#> 6  clinical-trials  Study progress
#> 7            sales           Sales
#> 8       healthcare    Bed planning
#> 9       enterprise    Service desk
#> 10     real-estate      House hunt
#> 11     environment     River watch
#> 12         explore      Bike share
#> 13        modeling      Trip model
#> 14           field       Field log
#> 15        research      Space desk
#> 16           notes           Notes
#> 17        projects      Exhibition
#> 18        calendar     Day planner
#> 19           media   Sound studies
#> 20    kitchen-sink    Control room
#>                                                                    description
#> 1                             Set a daily goal and compare a week of movement.
#> 2    Explore a sample portfolio and see how a price change affects allocation.
#> 3               Compare hourly forecasts and switch units across three cities.
#> 4                   Follow a harbor walk and plan your pace on an offline map.
#> 5    Compare operating profit across regions and inspect the quarterly ledger.
#> 6                      Filter recruitment status across fictional study sites.
#> 7               Model a discount and export the adjusted orders as a CSV file.
#> 8             Simulate admissions and discharges across three fictional wards.
#> 9                    Review purchase requests and keep a session decision log.
#> 10    Filter sample listings and estimate mortgage payments or save favorites.
#> 11     Compare daily river levels with a reference line across three stations.
#> 12                   Filter and sort station records and export the selection.
#> 13              Fit a simple regression and inspect predictions and residuals.
#> 14       Record bird observations and download a session log with coordinates.
#> 15 Retrieve astronomy sources offline or summarize matches with a local model.
#> 16                             Write and search a notebook during the session.
#> 17         Create tasks and assign owners or move work across a project board.
#> 18           Select a day in the monthly calendar and add events to an agenda.
#> 19           Play two original audio studies and inspect their musical scores.
#> 20       Try familiar Shiny inputs and bslib cards with a live swatch preview.
if (interactive()) {
  shiny::runApp(glass_demo("weather"))
}
sample_app <- tempfile(fileext = ".R")
glass_demo("health", file = sample_app)
unlink(sample_app)
```
