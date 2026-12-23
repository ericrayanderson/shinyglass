# Arrange dashboard panels and add keyboard shortcuts

Add a dashboard with an Edit layout button. Drag the handle or use the
earlier and later buttons. A focused handle also accepts arrow keys,
Home and End. Use
[`glass_toolbar()`](https://ericrayanderson.github.io/shinyglass/reference/glass_toolbar.md)
with `customize = TRUE` for a row of actions that users can hide and
rearrange. Both keep each Shiny control and its input ID. Use a regular
page with
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md).

## Usage

``` r
glass_dashboard(
  ...,
  id = NULL,
  label = "Dashboard",
  columns = 2L,
  keys = NULL,
  persist = FALSE
)

glass_shortcut(control, key)
```

## Arguments

- ...:

  Panels, usually
  [`bslib::card()`](https://rstudio.github.io/bslib/reference/card.html)
  objects.

- id:

  Unique ID for this layout. Use
  [`shiny::NS()`](https://rdrr.io/pkg/shiny/man/NS.html) inside modules.

- label:

  Accessible group name.

- columns:

  Maximum columns on a wide screen, from 1 to 4.

- keys:

  Stable, unique labels, one per item. The names of `...` are used if
  present. Use public labels without personal data.

- persist:

  Save layout order and hidden keys in browser storage under the current
  site, path and `id`. Requires an ID and stable labels. Input values
  are never saved. Use Reset to clear it.

- control:

  A single button, link or input. Buttons and links are activated. Other
  form controls receive focus.

- key:

  A modifier and a key, for example `"Mod+Enter"` or
  `"Mod+Shift+Enter"`. Mod means Command on a Mac and Control elsewhere.
  Use one letter, digit, slash or Enter. Avoid system and browser
  shortcuts. Keep the control visible for touch and keyboard access.
  Shortcuts pause while typing, composing text or using a dialog.

## Value

UI tags with a shared dependency loaded only when used.

## Examples

``` r
glass_dashboard(
  Traffic = shiny::plotOutput("traffic"),
  Sales = shiny::tableOutput("sales"),
  id = "overview", persist = TRUE
)
#> <div id="overview" class="sg-layout sg-layout-dashboard" data-sg-columns="2" data-sg-save="true" role="group" aria-label="Dashboard">
#>   <div class="sg-layout-list">
#>     <div class="sg-layout-item" data-sg-key="Traffic">
#>       <div class="shiny-plot-output html-fill-item" id="traffic" style="width:100%;height:400px;"></div>
#>     </div>
#>     <div class="sg-layout-item" data-sg-key="Sales">
#>       <div id="sales" class="shiny-html-output shiny-table-output"></div>
#>     </div>
#>   </div>
#> </div>
glass_shortcut(shiny::actionButton("flag", "Flag"), "Mod+Enter")
#> <div class="sg-key-command" data-sg-chord="Mod+Enter">
#>   <button id="flag" type="button" class="btn btn-default action-button"><span class="action-label">Flag</span></button>
#> </div>
```
