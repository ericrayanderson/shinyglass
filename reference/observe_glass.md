# Observe the appearance controls on a glass page

Register the three observers for the optional control row in
[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md).
Each ID defaults to the one used by the page.

## Usage

``` r
observe_glass(
  input,
  session,
  toggle_id = "glass_toggle",
  intensity_id = "glass_intensity",
  accent_id = "glass_accent"
)
```

## Arguments

- input, session:

  Shiny server `input` and `session` objects.

- toggle_id:

  Input ID of the appearance toggle.

- intensity_id:

  Input ID of the intensity slider.

- accent_id:

  Input ID of the accent selector.

## Value

`NULL`, invisibly.

## Details

- [`observe_glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_theme_toggle.md)
  follows the appearance toggle.

- [`observe_glass_intensity()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_intensity.md)
  follows the intensity slider.

- [`observe_glass_accent()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass_accent.md)
  follows the selected color.

## See also

[`glass_page()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)

## Examples

``` r
if (interactive()) {
  library(shiny)
  ui <- glass_page(title = "Hello, glass", controls = TRUE, plotOutput("plot"))
  server <- function(input, output, session) {
    observe_glass(input, session)
    output$plot <- renderPlot(plot(1:10), bg = "transparent")
  }
  shinyApp(ui, server)
}
```
