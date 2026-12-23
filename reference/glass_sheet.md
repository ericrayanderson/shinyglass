# Sheets, popovers and user feedback

Sheets contain a trigger and native modal dialog. Place them inside the
page. Confirmation sends an action button click only on confirmation.
Use [`shiny::renderUI()`](https://rdrr.io/pkg/shiny/man/renderUI.html)
to replace progress and feedback as work proceeds.

## Usage

``` r
glass_sheet(..., trigger = "Open", title = "Details")

glass_bottom_sheet(..., trigger = "Open", title = "Details")

glass_popover(trigger, ..., title = NULL)

glass_notification(message, title = NULL)

glass_toast(message, duration = 0)

glass_progress(value = NULL, max = 100, label = "Progress")

glass_skeleton(lines = 3, label = "Loading")

glass_empty_state(title = "No results", message = NULL, ...)

glass_error_state(message, title = "Something went wrong", ...)

glass_confirmation_dialog(
  inputId,
  trigger,
  title,
  message,
  confirm = "Confirm"
)
```

## Arguments

- ...:

  Content tags.

- trigger:

  Opening caption, or a UI tag for popovers.

- title:

  Heading text.

- message:

  Description or status text.

- duration:

  Toast duration in seconds. Zero keeps it until dismissed.

- value, max:

  Progress and maximum, or NULL for indeterminate progress.

- label:

  Accessible name.

- lines:

  Number of placeholder lines.

- inputId:

  Action button ID.

- confirm:

  Confirmation caption.

## Value

Shiny UI tags.

## Examples

``` r
glass_sheet(glass_switch("markers", "Markers"), title = "Map options")
#> <div class="sg-dialog-host">
#>   <button type="button" class="sg-open" aria-haspopup="dialog">Open</button>
#>   <dialog class="sg-dialog sg-sheet" aria-label="Map options">
#>     <header>
#>       <strong>Map options</strong>
#>       <button class="sg-close" type="button">Close</button>
#>     </header>
#>     <div class="sg-switch">
#>       <div class="form-group shiny-input-container">
#>         <div class="checkbox">
#>           <label>
#>             <input id="markers" type="checkbox" class="shiny-input-checkbox"/>
#>             <span>Markers</span>
#>           </label>
#>         </div>
#>       </div>
#>     </div>
#>   </dialog>
#> </div>
glass_progress(35)
#> <progress class="sg-progress" aria-label="Progress" value="35" max="100"></progress>
```
