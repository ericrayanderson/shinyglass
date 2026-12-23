# Data displays and brand colors

Use an opaque chart surface when marks must look the same over
photographs, gradients and plain backgrounds. Keep a separate input for
data filters. Inside a render expression, pass `input = input` so a
change of light or dark appearance invalidates the chart. Changing glass
intensity alone should leave the visualization intact.

``` r

library(shinyglass)
glass_palette(5)
```

    ## [1] "#0072B2" "#D55E00" "#009E73" "#CC79A7" "#E69F00"

``` r

glass_palette(5, "diverging", "dark")
```

    ## [1] "#F7A970" "#B16942" "#444956" "#4F7FBC" "#98D6FF"

``` r

glass_brand("#006747")
```

    ## $primary
    ## [1] "#006747"
    ## 
    ## $on_primary
    ## [1] "#FFFFFF"
    ## 
    ## $text
    ## [1] "#006747"
    ## 
    ## $background
    ## [1] "#FFFFFF"
    ## 
    ## $ratio
    ## [1] 6.928211
    ## 
    ## $tints
    ## [1] "#FFFFFF" "#CCE1DA" "#99C2B5" "#66A491" "#33856C" "#006747"

Use the same series order across panels. Add labels, symbols or line
patterns for people who cannot distinguish the colors. For a diverging
chart, center the limits on the meaningful reference value.

``` r

output$chart <- shiny::renderPlot({
  ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg, color = factor(cyl),
                                       shape = factor(cyl))) +
    ggplot2::geom_point(size = 3) +
    scale_color_glass(input = input) +
    theme_glass(input = input, surface = "opaque")
})
```

## Let plots follow the session

The optional [shinyglassviz
package](https://github.com/ericrayanderson/shinyglass/tree/main/extras/shinyglassviz)
works with shinyglass 1.0.0 or later. It keeps
[`plotOutput()`](https://rdrr.io/pkg/shiny/man/plotOutput.html),
including its click bindings, and follows each session’s light or dark
appearance. The main package works independently. For a base plot, the
server change can be as small as replacing
[`renderPlot()`](https://rdrr.io/pkg/shiny/man/renderPlot.html).

``` diff
- output$distance <- renderPlot(plot(cars, pch = 19))
+ output$distance <- shinyglassviz::render_glass_plot(plot(cars, pch = 19))
```

The same renderer accepts a ggplot object. Use `save_glass_plot()` in a
download handler to produce a PNG, PDF or SVG with an opaque background.

## Save a plot

A browser background is separate from the plot file. Pass
`surface = "opaque"` to
[`theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/theme_glass.md)
to make the exported plot and panel solid. Pick an explicit appearance
for a file that someone will view away from the app.

``` r

ink <- glass_plot_colors("dark")$ink
p <- ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg)) +
  ggplot2::geom_point(colour = ink) +
  theme_glass("dark", surface = "opaque",
              axis.title.x = ggplot2::element_text(face = "bold"))
ggplot2::ggsave("mileage.png", p, width = 6, height = 4, dpi = 180)
```

With ggplot2 4.0 or later the default points and lines already follow
the theme. Earlier releases use the color set on each layer. The setting
in the example works with either version and leaves other plots alone.

## Interactive outputs

| Library | Usage |
|----|----|
| Plotly | `plotly_glass(p, input = input, surface = "opaque")` |
| Highcharts | `highcharter_glass(hc, input = input)` |
| ECharts | `echarts4r_glass(e, input = input)` |
| Interactive SVG | `ggiraph_glass(g, input = input)` |
| Tables | `gt_theme_glass(tbl, input = input, surface = "opaque")` |
| React tables | `reactable::reactable(df, theme = reactable_theme_glass(input = input))` |
| DataTables | `DT::datatable(df, options = dt_options_glass(scroll_x = TRUE))` |
| Leaflet | `do.call(leaflet::popupOptions, glass_map_options("leaflet"))` |
| MapLibre | `do.call(mapgl::popup_style, glass_map_options("mapgl", input = input))` |

Map settings apply to the popup. Choose the tile provider, attribution
and data layer colors separately. Each adapter uses the optional package
for that output. No network request is needed to calculate the colors.

## Branding

Supply a local PNG path to
[`glass_brand()`](https://ericrayanderson.github.io/shinyglass/reference/glass_brand.md)
to extract a candidate accent, or start from a hex value. Use the
original for large marks, the adjusted text on the measured background
and the matching ink on solid buttons. Contrast depends on the final
rendered backdrop.

``` r

brand <- glass_brand("#007AFF", background = "#FFFFFF")
brand$ratio
```

    ## [1] 4.512903

``` r

tokens <- list(primary = brand$primary, "on-primary" = brand$on_primary)
json <- glass_export_tokens(tokens, format = "figma")
glass_import_tokens(json)
```

    ## $`--glass-primary`
    ## [1] "#007AFF"
    ## 
    ## $`--glass-on-primary`
    ## [1] "#000000"

The design exchange uses flat Tokens Studio values. Pass the JSON text
to the importer directly. Custom properties containing URLs are excluded
from import. To print the page, use
[`glass_flatten()`](https://ericrayanderson.github.io/shinyglass/reference/glass_flatten.md)
or the browser print stylesheet. Export plots with an opaque theme,
explicit dimensions and a legend that remains understandable without
hover.
