# Navigation and toolbars

These components use ordinary Shiny IDs and native buttons. Use
[`shiny::NS()`](https://rdrr.io/pkg/shiny/man/NS.html) on input IDs
inside modules. Use
[`shiny::updateRadioButtons()`](https://rdrr.io/pkg/shiny/man/updateRadioButtons.html)
for the tab bar or segmented control. Pass
[`bslib::nav_panel()`](https://rstudio.github.io/bslib/reference/nav-items.html)
children to the navigation stack. A command palette filters action
buttons by label.

## Usage

``` r
glass_toolbar(
  ...,
  label = "Tools",
  customize = FALSE,
  id = NULL,
  keys = NULL,
  persist = FALSE
)

glass_tabbar(inputId, label, choices, selected = NULL)

glass_segmented_control(inputId, label, choices, selected = NULL)

glass_navigation_stack(..., inputId = NULL, selected = NULL)

glass_inspector(..., title = "Inspector", open = TRUE)

glass_command_palette(..., trigger = "Commands", shortcut = FALSE)

glass_search_field(inputId, label = "Search", value = "", placeholder = "")

glass_breadcrumbs(..., label = "Breadcrumb")

glass_floating_menu(..., trigger = "Menu")

glass_dock(..., label = "Quick actions")
```

## Arguments

- ...:

  Child tags, or nav panels in a navigation stack.

- label:

  Accessible name or visible input label.

- customize:

  Offer controls for hiding and reordering toolbar items.

- id, keys, persist:

  Layout settings as in
  [`glass_dashboard()`](https://ericrayanderson.github.io/shinyglass/reference/glass_dashboard.md).

- inputId:

  Shiny input ID.

- choices:

  Choices as in
  [`shiny::radioButtons()`](https://rdrr.io/pkg/shiny/man/radioButtons.html).

- selected:

  Initially selected value.

- title:

  Visible heading.

- open:

  Initially expand the inspector.

- trigger:

  Button caption.

- shortcut:

  Enable `Ctrl+K` or `Command+K` for this palette.

- value, placeholder:

  Initial search text and empty field hint.

## Value

UI tags for a glass themed Shiny page.

## Examples

``` r
glass_toolbar(glass_search_field("q"), glass_segmented_control("period",
  "Period", c("Week", "Month")))
#> <div class="sg-group sg-toolbar" role="group" aria-label="Tools">
#>   <div class="sg-search">
#>     <div class="form-group shiny-input-container">
#>       <label class="control-label" id="q-label" for="q">Search</label>
#>       <input id="q" type="text" class="shiny-input-text form-control" value="" placeholder="" data-update-on="change"/>
#>     </div>
#>   </div>
#>   <div class="sg-choices sg-segments">
#>     <div id="period" class="form-group shiny-input-radiogroup shiny-input-container shiny-input-container-inline" role="radiogroup" aria-labelledby="period-label">
#>       <label class="control-label" id="period-label" for="period">Period</label>
#>       <div class="shiny-options-group">
#>         <label class="radio-inline">
#>           <input type="radio" name="period" value="Week" checked="checked"/>
#>           <span>Week</span>
#>         </label>
#>         <label class="radio-inline">
#>           <input type="radio" name="period" value="Month"/>
#>           <span>Month</span>
#>         </label>
#>       </div>
#>     </div>
#>   </div>
#> </div>
glass_command_palette(shiny::actionButton("save", "Save document"))
#> <div class="sg-dialog-host">
#>   <button type="button" class="sg-open" aria-haspopup="dialog">Commands</button>
#>   <dialog class="sg-dialog sg-commands" aria-label="Commands">
#>     <header>
#>       <strong>Commands</strong>
#>       <button class="sg-close" type="button">Close</button>
#>     </header>
#>     <input type="search" class="sg-command-query" autocomplete="off" placeholder="Find a command" aria-label="Find a command"/>
#>     <div class="sg-command-items">
#>       <button id="save" type="button" class="btn btn-default action-button"><span class="action-label">Save document</span></button>
#>     </div>
#>   </dialog>
#> </div>
```
