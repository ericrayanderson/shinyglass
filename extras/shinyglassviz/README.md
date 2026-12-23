# shinyglassviz

Plots can follow the light or dark appearance of each visitor's Shiny session.
Keep your existing `plotOutput()`, plot expression and click handlers.

```diff
- output$distance <- renderPlot(plot(cars, pch = 19))
+ output$distance <- shinyglassviz::render_glass_plot(plot(cars, pch = 19))
```

## Try the example

Install shinyglass 1.0 and this optional companion from the same repository.
The example uses ggplot2 and bslib.

```r
# install.packages(c("remotes", "ggplot2"))
remotes::install_github("ericrayanderson/shinyglass")
remotes::install_github("ericrayanderson/shinyglass", subdir = "extras/shinyglassviz")
shiny::runApp(system.file("examples/air.R", package = "shinyglassviz", mustWork = TRUE))
```

Change months, choose a reading or click a point. Open the daily readings
table to see the underlying data. Switch the system appearance, then save
a PNG. Both plots and the saved image follow the new colors.

## Use it with an existing app

Use `shinyglass::glass_app(ui, server)` at the end of your app. In your server
or module, pass a base plot expression or return a ggplot object directly.

```r
chart <- reactive({
  ggplot2::ggplot(cars, ggplot2::aes(speed, dist)) +
    ggplot2::geom_point() +
    ggplot2::labs(x = "Speed (mph)", y = "Stopping distance (ft)")
})

output$distance <- shinyglassviz::render_glass_plot(
  chart(), alt = "Stopping distances generally increase with speed."
)

output$save <- downloadHandler(
  filename = function() "distance.pdf",
  content = function(path) shinyglassviz::save_glass_plot(path, chart(), format = "pdf")
)
```

For this example include `plotOutput("distance")` and `downloadButton("save")`
in your UI. The renderer keeps ggplot scales, explicit layer colors and layout.
Default points and lines follow the appearance with ggplot2 4.0 or newer.
On earlier versions, pass `colour = shinyglass::glass_plot_colors(input = input)$ink`
to the layer. Check custom colors in both appearances.

- Pin either function to `preset = "light"` or `"dark"` for a fixed palette.
- Use `surface = "clear"` to keep the live plot transparent. Downloads use a solid background.
- For `bindCache()`, include your plot inputs and `input$glass_resolved_preset` in the key.
  In modules use the page's input via `session$rootScope()$input`.
- Outside Shiny, `save_glass_plot()` defaults to light and infers the format from
  a new file's extension. PNG, PDF and SVG are supported. SVG needs Cairo.
  Existing files are preserved.
