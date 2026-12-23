# Applying shinyglass to dreamRs apps

This directory contains examples from [dreamRs/shinyapps](https://github.com/dreamRs/shinyapps),
distributed under the [original GPL-3 license](LICENSE). The shinyglass
project maintains the adaptations. These examples do not imply endorsement
or use of shinyglass by their original authors.

## Try an existing app

Install the current shinyglass package and the app's dependencies. From
a checkout of this repository, run one of these commands.

```r
shiny::runApp("inst/shinyapps/tdb-naissances/app-glass.R")
shiny::runApp("inst/shinyapps/ratp-traffic/app-glass.R")
shiny::runApp("inst/shinyapps/olympic-medals/app-glass.R")
shiny::runApp("inst/shinyapps/gh-dashboard/app-glass.R")
```

The sources and data are kept out of the CRAN package. The files in
`inst/examples/dreamrs-*.R` list dependencies and also work as command-line
launchers, for example `Rscript inst/examples/dreamrs-tdb-naissances.R`.
Those launchers read `SHINYGLASS_PRESET` (auto, light or dark), and
optional `SHINYGLASS_HOST` and `SHINYGLASS_PORT` settings.

| Example | What it exercises | Resources |
| --- | --- | --- |
| Births in France | A bslib theme with its original accent, animated data, charts and a sidebar list | Local RDS files. The original page requests Poppins from Google Fonts. |
| Paris metro | A Bootstrap 3 theme, filters, an interactive map and a long French title | Local station data. Optional street tiles from OpenStreetMap or Esri. |
| Olympic medals | A customized version with a chart, a table and a phone preview | Local RDS data and artwork |
| GitHub dashboard | Shiny widgets, search and dynamic UI | Calls the GitHub API. Traffic for owned repositories requires credentials. |

The three split-file launchers source the existing `global.R`, `ui.R`
and `server.R`, then call `shinyglass::glass_app(ui, server)`.
The Paris metro demo now draws the original route data locally to replace
a retired tile service. It searches stations locally and loads street
tiles only on request. The 2017 data has stops but no route geometry
for line 7 bis. The app identifies this in the map legend.

Each transfer station appears once on the network map. Station rankings
combine all selected day types. A line total counts entrances to the
stations on that line, including entrances at shared stations. Adding
line totals together would count some entrances more than once.
The Olympic example has additional layout changes for the hosted demo.

To upgrade your own split app, wrap the final UI expression in
`shinyglass::glass(...)`. Leave Shiny in charge of loading the files.
