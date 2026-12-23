# Try it

## Try it in your browser

[Open Orchard survey in the Shinylive
editor](https://ericrayanderson.github.io/shinyglass/playground/index.html).
Choose **Next tree** to update the chart and table. The first visit
downloads WebR, which can take a minute. No local installation is
needed.

The editor opens the R code and a portable stylesheet. Try changing
`"Orchard survey"` to your own title in `app.R`. Run the app again.
Remove the `tags$head(...)` line to compare plain Shiny. This example
uses the CSS features of shinyglass that work in WebAssembly.

If your browser clips a long editor link, follow the [local export
instructions](https://ericrayanderson.github.io/shinyglass/articles/compatibility.html#shinylive-and-webr).
Use only public example data in shared editor links.

## Try the same launch change locally

``` r

shinyglass::glass_demo("weather", plain = TRUE)
# Close that app before starting the styled copy.
shinyglass::glass_demo("weather")
```

To style an existing R app, replace its final `shinyApp(ui, server)`
with `shinyglass::glass_app(ui, server)`. This keeps the existing page
and reactive code.

## Hosted demos

[Harbor notes](https://ericrayanderson.shinyapps.io/glass-chat/) is the
flagship chat. The [basics
demo](https://ericrayanderson.shinyapps.io/glass-demo/) is a full Shiny
app with theme persistence, intensity, accent wells, and
[`theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/theme_glass.md)
plots. Apps may take a moment to wake up.

## Run the controls example in R

To try the full runtime, including theme persistence, use the installed
package in an R session.

``` r

library(shiny)
library(shinyglass)

ui <- glass_page(
  controls = TRUE,
  title = "shinyglass playground",
  persist = TRUE,
  scene = "tahoe",
  sliderInput("n", "Points", 10, 80, 30),
  plotOutput("p", height = "280px")
)

server <- function(input, output, session) {
  observe_glass(input, session)
  output$p <- renderPlot({
    pal <- glass_plot_colors(input = input)
    plot(
      seq_len(input$n),
      sin(seq_len(input$n) / 4),
      col = pal$fill,
      pch = 16,
      fg = pal$ink,
      col.axis = pal$ink
    )
  }, bg = "transparent")
}

shinyApp(ui, server)
```

The same app lives at `inst/examples/playground.R` in the source
repository.
