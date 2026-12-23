# Plot / table surface select

Drop-in
[`shiny::selectInput()`](https://rdrr.io/pkg/shiny/man/selectInput.html)
that applies `window.shinyglass.setPlotSurface()` immediately. Pair with
[`observe_glass_plot_surface()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_plot_surface.md)
so the server stays in sync.

## Usage

``` r
glass_plot_surface_input(
  inputId = "plot_surface",
  label = "Plot / table surface",
  selected = c("opaque", "clear"),
  width = NULL
)
```

## Arguments

- inputId:

  The `input` slot that will be used to access the value.

- label:

  Display label (or `NULL` for none).

- selected:

  `"opaque"` (default) or `"clear"`. Match the initial `plot_surface`
  setting in your app.

- width:

  The width of the input (e.g. `"100%"`).

## Value

A
[`shiny::selectInput()`](https://rdrr.io/pkg/shiny/man/selectInput.html)
tag marked for client bindings.

## See also

[`observe_glass_plot_surface()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_plot_surface.md),
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)

## Examples

``` r
glass_plot_surface_input(selected = "opaque")
#> <div class="form-group shiny-input-container">
#>   <label class="control-label" id="plot_surface-label" for="plot_surface">Plot / table surface</label>
#>   <div>
#>     <select id="plot_surface" class="shiny-input-select glass-plot-surface-input" data-glass-plot-surface-input="plot_surface"><option value="clear">Clear (show wallpaper)</option>
#> <option value="opaque" selected>Opaque (readable)</option></select>
#>     <script type="application/json" data-for="plot_surface" data-nonempty="">{"plugins":["selectize-plugin-a11y"]}</script>
#>   </div>
#> </div>
```
