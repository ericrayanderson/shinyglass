# Glass input controls

Sliders, steppers, pickers, dates, tokens and chips retain their
standard Shiny update functions. Color values are six-digit hex strings.
Token entry uses Selectize with creation enabled. Validate user input on
the server.

## Usage

``` r
glass_switch(inputId, label, value = FALSE)

glass_slider(inputId, label, min, max, value, step = NULL)

glass_range_slider(inputId, label, min, max, value, step = NULL)

glass_stepper(inputId, label, value = 0, min = NA, max = NA, step = 1)

glass_picker(inputId, label, choices, selected = NULL, multiple = FALSE)

glass_date_picker(inputId, label, value = NULL)

glass_date_range(inputId, label, start = NULL, end = NULL)

glass_color_picker(inputId, label, value = "#007aff")

glass_filter_chips(inputId, label, choices, selected = NULL)

glass_token_input(inputId, label, choices = character(), selected = NULL)
```

## Arguments

- inputId:

  Shiny input ID, namespaced inside a module.

- label:

  Input label.

- value:

  Initial value. Range sliders require a pair of values.

- min, max, step:

  Input limits and increment.

- choices, selected:

  Available and initially selected values.

- multiple:

  Allow multiple values.

- start, end:

  Initial dates.

## Value

A Shiny input.

## Examples

``` r
glass_switch("grid", "Show grid")
#> <div class="sg-switch">
#>   <div class="form-group shiny-input-container">
#>     <div class="checkbox">
#>       <label>
#>         <input id="grid" type="checkbox" class="shiny-input-checkbox"/>
#>         <span>Show grid</span>
#>       </label>
#>     </div>
#>   </div>
#> </div>
glass_range_slider("prices", "Price", 0, 100, c(10, 80))
#> <div class="sg-slider">
#>   <div class="form-group shiny-input-container">
#>     <label class="control-label" id="prices-label" for="prices">Price</label>
#>     <input class="js-range-slider" id="prices" data-skin="shiny" data-type="double" data-min="0" data-max="100" data-from="10" data-to="80" data-step="1" data-grid="true" data-grid-num="10" data-grid-snap="false" data-prettify-separator="," data-prettify-enabled="true" data-keyboard="true" data-drag-interval="true" data-data-type="number"/>
#>   </div>
#> </div>
```
