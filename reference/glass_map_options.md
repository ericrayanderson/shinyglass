# Coordinate interactive charts, tables and maps

Call inside a render expression with `input = input` for automatic mode
updates. For Leaflet maps, use
[`do.call()`](https://rdrr.io/r/base/do.call.html) to pass the list to
`leaflet::popupOptions`. For `mapgl`, use `mapgl::popup_style` or
`mapgl::tooltip_style`. Pass the table theme to
`reactable::reactable(theme = ...)`.

## Usage

``` r
glass_map_options(engine = c("leaflet", "mapgl"), preset = NULL, input = NULL)

reactable_theme_glass(preset = NULL, input = NULL, ...)

highcharter_glass(widget, preset = NULL, input = NULL)

echarts4r_glass(widget, preset = NULL, input = NULL)

ggiraph_glass(widget, preset = NULL, input = NULL)
```

## Arguments

- engine:

  Map library.

- preset, input:

  Explicit appearance or reactive Shiny input.

- ...:

  Extra widget settings for the table theme.

- widget:

  A widget produced by `highcharter`, `echarts4r` or `ggiraph`.

## Value

A styled widget, table theme or list of map arguments.

## Examples

``` r
glass_map_options("leaflet")
#> $className
#> [1] "sg-map-popup"
#> 
#> $keepInView
#> [1] TRUE
#> 
glass_map_options("mapgl", preset = "dark")
#> $background_color
#> [1] "#1C1C1E"
#> 
#> $background_opacity
#> [1] 1
#> 
#> $text_color
#> [1] "#f5f5f7"
#> 
#> $border_radius
#> [1] 14
#> 
#> $padding
#> [1] 12
#> 
```
