# Light / dark / auto theme toggle buttons

Switch the preset with a group of buttons. The browser applies the
choice immediately. Use
[`observe_glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_theme_toggle.md)
to keep the server in sync.

## Usage

``` r
glass_theme_toggle(
  inputId = "glass_toggle",
  selected = c("auto", "light", "dark"),
  labels = c(light = "Light", dark = "Dark", auto = "Auto (OS)"),
  class = "glass-theme-toggle"
)
```

## Arguments

- inputId:

  Base id. Buttons are `{inputId}_light`, `{inputId}_dark`, and
  `{inputId}_auto`.

- selected:

  Initially highlighted mode (`"light"`, `"dark"`, or `"auto"`).
  Cosmetic only; the page theme still comes from
  [`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

- labels:

  Named character vector for button labels. Names must be `light`,
  `dark`, and/or `auto`.

- class:

  Extra CSS classes for the wrapper.

## Value

An
[`htmltools::tag()`](https://rstudio.github.io/htmltools/reference/builder.html)
button group.

## See also

[`observe_glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_theme_toggle.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md),
[`glass_preset_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_preset_input.md)

## Examples

``` r
glass_theme_toggle(selected = "dark")
#> <div class="glass-theme-toggle" role="group" aria-label="Glass theme preset">
#>   <button aria-pressed="false" class="btn btn-default action-button btn-sm btn-secondary" data-glass-preset-mode="light" id="glass_toggle_light" type="button"><span class="action-label">Light</span></button>
#>   <button aria-pressed="true" class="btn btn-default action-button btn-sm btn-primary" data-glass-preset-mode="dark" id="glass_toggle_dark" type="button"><span class="action-label">Dark</span></button>
#>   <button aria-pressed="false" class="btn btn-default action-button btn-sm btn-secondary" data-glass-preset-mode="auto" id="glass_toggle_auto" type="button"><span class="action-label">Auto (OS)</span></button>
#> </div>
```
