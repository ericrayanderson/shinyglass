# Run and adapt a starter app

## Compare the same app

Call
[`glass_demo()`](https://ericrayanderson.github.io/shinyglass/reference/glass_demo.md)
to see the catalog. Try an example from the console. Close the running
app before starting the next one.

``` r

shinyglass::glass_demo("weather")
shinyglass::glass_demo("weather", plain = TRUE)
```

Each pair has identical UI and server code. The only R difference is the
final call to `shinyglass::glass_app(ui, server)` or
`shinyApp(ui, server)`. Resize the window, change tabs and edit the same
input in each version. The examples use standard Shiny controls and
bslib 0.6.2 or later.

## Make the example your own

Save either version in an existing folder. Choose a new file name. The
helper refuses to replace a file that already exists.

``` r

shinyglass::glass_demo("maps", file = "app.R")
shiny::runApp("app.R")
```

A plain copy runs with Shiny and bslib alone. Use
`shinyglass::glass_migrate("app.R")` to preview the change you would
make to its launch call. The same approach works in your own app.

## Shiny for Python

The Python package uses the same names. In each script the import
changes from `from shiny import App` to
`from shinyglass import glass_app as App`. Both versions keep the call
to `App(app_ui, server)`.

``` python
from shinyglass import glass_demo

print(glass_demo())
glass_demo("maps", file="app.py")
glass_demo("weather", plain=True).run()
```

To run a saved copy, use `shiny run app.py` in the project folder.

## Catalog

| Name | Title | Try it |
|:---|:---|:---|
| health | Activity | Set a daily goal and compare a week of movement. |
| portfolio | Portfolio | Explore a sample portfolio and see how a price change affects allocation. |
| weather | Forecast | Compare hourly forecasts and switch units across three cities. |
| maps | Trail guide | Follow an offline route and inspect stops along the way. |

The examples use illustrative data. Changes to notes, controls and other
app state last only for the current session unless you download a copy.
