# Run and adapt a starter app

## Compare the same app

Open the [app
gallery](https://ericrayanderson.github.io/shinyglass/gallery/index.html)
to compare screenshots, choose R or Python and download either version.
The phone and desktop images come from running each app in a browser.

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
| maps | Trail guide | Follow a harbor walk and plan your pace on an offline map. |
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

## Create a project

For a new folder, use the New Project wizard in RStudio and choose
**Shiny app with shinyglass**. Select `starter` for a small weather app
or `mobile` for Day hikes. Pick `dashboard` for Home energy or `desktop`
for the field guide. You can create the same files from any R console.

``` r

shinyglass::glass_project("hikes", "mobile")
shiny::runApp("hikes")
```

In Python use `glass_project("hikes", "mobile")` from shinyglass and run
`shiny run hikes/app.py`. Try the Quarry route and select **Plan**. Give
yourself 15 minutes of rest. At 15 minutes per kilometer, a 6 km walk
with that break takes 105 minutes. The routes are examples.

### Home screen installation

The mobile project includes a web app manifest, icons and a service
worker. Serve the project at its own HTTPS path with a trailing slash,
for example `https://example.org/hikes/`. In Safari, use the Share menu
and choose **Add to Home Screen**. In supporting desktop and Android
browsers use the install option in the address bar or browser menu.

To enable installation in an existing app, first run
`shinyglass::glass_install_files("www", name = "My app")` once in the
app directory. Add `shinyglass::glass_mobile(installable = TRUE)` in the
UI, for example as the header of a bslib page. Use your own PNG icons of
the same sizes if desired. Ensure the server exposes these files
directly under the app path. Check your deployment policies before
including the worker. If a different worker controls that path,
shinyglass leaves it in charge.

Shiny still needs a live server. The worker shows a reconnect link on a
network failure when opening the app. It never caches app responses or
restores lost sessions. Browsers and hosts determine which install
options appear. If you only want to restyle your existing app, call
`shinyglass::glass_app(ui, server)` and skip these steps.

### Arrange a dashboard

``` r

shinyglass::glass_project("energy", "dashboard")
shiny::runApp("energy")
```

Choose **Edit layout**. Drag a handle or tap its arrows. To move a card
with the keyboard, focus its handle and press an arrow key, Home or End.
Press **Done** to hide the handles. Change the price and move the
Scenario card. The estimate still uses the same input and server logic.

For an existing group of cards, pass the cards to
[`glass_dashboard()`](https://ericrayanderson.github.io/shinyglass/reference/glass_dashboard.md).
In R you can use named arguments for stable labels. In Python pass a
list such as `keys=["Sales", "Returns"]`. A unique layout ID and
`persist = TRUE` save the order in this browser. Choose **Reset** while
editing to clear that layout. Storage is shared by users of the same
browser profile at this site, path and ID. Use public labels and leave
persistence off on shared computers. The control values stay in Shiny.

``` r

library(shinyglass)

glass_toolbar(
  Find = glass_shortcut(shiny::textInput("q", "Find"), "Mod+Shift+Enter"),
  Print = shiny::actionButton("print", "Print"),
  label = "Report tools", id = "report", customize = TRUE, persist = TRUE
)
```

In a toolbar, select **Customize** to hide or show actions as well as
move them. The shortcut focuses the text input on Control-Shift-Enter or
Command-Shift-Enter if the browser has not reserved that combination.
Always offer a visible way to perform the action. Avoid shortcuts that
conflict with the browser, assistive technology or the operating system.

### Browse places with a desktop toolbar

``` r

shinyglass::glass_project("guide", "desktop")
shiny::runApp("guide")
```

The field guide combines a bslib sidebar, compact controls and an
inspector. Press **Next**, then **Save**. Switch the collection to
**Saved** to see your selection. Saved places last for the current
session. **Customize** changes the toolbar for the next visit too.
Choose **Commands** to run any action even if you removed its button.

Outside a text field, use Control on Windows or Linux and Command on a
Mac. Combine it with slash to search, Enter to save or remove a place,
and Shift plus Enter for the next place. The commands also work with a
mouse or touch. Try a narrow window to see the sidebar become a sheet.

To use the Python version, call `glass_project("guide", "desktop")` and
run `shiny run guide/app.py`. In either version, the sample text and
illustrations are local files in the project’s public `www` folder. Keep
sensitive files out of that folder.
