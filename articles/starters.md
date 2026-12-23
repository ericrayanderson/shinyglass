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

### Test a workflow

Use `glass_demo("sales")` to try a sidebar, a chart and a download.
Select Store, apply a discount and open Orders. The CSV should include
only the selected channel, with the discount applied. On a narrow phone
use the sidebar button beside the title to open the filters.

Use `glass_demo("explore")` to try a day range, a table and an empty
selection. Clear all stations, then pick one to restore the results. Use
`glass_demo("real-estate")` to test a changing set of choices. Reduce
the budget until there are no matches, then raise it again.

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

## Try the research assistant

The research example searches four short astronomy summaries. It uses
word overlap and links each matching source to NASA. Try asking for Mars
or Venus. Opening a link visits NASA in a new tab.

To add a generated summary, run Ollama on the same computer as the app.
Choose a model already installed there. For R, install the optional
`ellmer` package as well. Set the `RESEARCH_MODEL` environment variable
to that model name before launching the example. For instance, in R,
with a local model named `gemma3:1b` already installed, run

``` r

Sys.setenv(RESEARCH_MODEL = "gemma3:1b")
shinyglass::glass_demo("research")
```

Select the Ollama checkbox and press **Find evidence**. Only the
question and the matching summaries go to the Ollama service on the app
server. Choose a local model and use public questions. Check the summary
against the sources. Leave the checkbox clear for keyword search alone.
The example uses synchronous calls, so run it locally for one user at a
time.

## Catalog

| Name | Title | Try it |
|:---|:---|:---|
| health | Activity | Set a daily goal and compare a week of movement. |
| portfolio | Portfolio | Explore a sample portfolio and see how a price change affects allocation. |
| weather | Forecast | Compare hourly forecasts and switch units across three cities. |
| maps | Trail guide | Follow an offline route and inspect stops along the way. |
| executive | Business review | Compare operating profit across regions and inspect the quarterly ledger. |
| clinical-trials | Study progress | Filter recruitment status across fictional study sites. |
| sales | Sales | Model a discount and export the adjusted orders as a CSV file. |
| healthcare | Bed planning | Simulate admissions and discharges across three fictional wards. |
| enterprise | Service desk | Review purchase requests and keep a session decision log. |
| real-estate | House hunt | Filter sample listings and estimate mortgage payments or save favorites. |
| environment | River watch | Compare daily river levels with a reference line across three stations. |
| explore | Bike share | Filter and sort station records and export the selection. |
| modeling | Trip model | Fit a simple regression and inspect predictions and residuals. |
| field | Field log | Record bird observations and download a session log with coordinates. |
| research | Space desk | Retrieve astronomy sources offline or summarize matches with a local model. |
| notes | Notes | Write and search a notebook during the session. |
| projects | Exhibition | Create tasks and assign owners or move work across a project board. |
| calendar | Day planner | Select a day in the monthly calendar and add events to an agenda. |
| media | Sound studies | Play two original audio studies and inspect their musical scores. |
| kitchen-sink | Control room | Try familiar Shiny inputs and bslib cards with a live swatch preview. |

The examples use illustrative data. Changes to notes, controls and other
app state last only for the current session unless you download a copy.
