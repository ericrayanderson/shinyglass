# Observe [`glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_toggle.md) buttons on the server

Wires the three toggle inputs to
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md)
so session state stays aligned with the client (needed on some hosts
that rewrite 'shiny' messaging).

## Usage

``` r
observe_glass_theme_toggle(input, session, inputId = "glass_toggle")
```

## Arguments

- input:

  The server `input` object.

- session:

  The server `session` object.

- inputId:

  Same base id passed to
  [`glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_toggle.md).

## Value

`NULL`, invisibly. Called for side effects (registers observers).

## See also

[`glass_theme_toggle()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_toggle.md),
[`update_glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/update_glass_theme.md),
[`observe_glass()`](https://ericrayanderson.github.io/shinyglass/reference/observe_glass.md)

## Examples

``` r
if (interactive()) {
  library(shiny)
  ui <- fluidPage(
    theme = glass_theme(),
    glass_theme_toggle()
  )
  server <- function(input, output, session) {
    observe_glass_theme_toggle(input, session)
  }
  shinyApp(ui, server)
}
```
