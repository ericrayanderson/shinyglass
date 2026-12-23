# Data palettes and chart scales

Use categorical colors for independent series, sequential colors for
ordered measurements and diverging colors for departures from a
midpoint. The accessible palette uses the Okabe and Ito color set with a
contrasting neutral. Repeat the series names, line types or shapes in
the visualization so that interpretation does not rely solely on hue.

## Usage

``` r
glass_palette(
  n = 6,
  type = c("accessible", "categorical", "sequential", "diverging"),
  preset = NULL,
  input = NULL,
  reverse = FALSE
)

scale_color_glass(
  ...,
  type = "accessible",
  preset = NULL,
  input = NULL,
  reverse = FALSE
)

scale_fill_glass(
  ...,
  type = "accessible",
  preset = NULL,
  input = NULL,
  reverse = FALSE
)
```

## Arguments

- n:

  Number of colors. Discrete sets have at most eight.

- type:

  Palette family.

- preset, input:

  Explicit appearance or the Shiny input with resolved mode.

- reverse:

  Reverse the scale.

- ...:

  Passed to the corresponding ggplot2 scale.

## Value

A character vector of colors, or a ggplot2 scale.

## Examples

``` r
glass_palette(5)
#> [1] "#0072B2" "#D55E00" "#009E73" "#CC79A7" "#E69F00"
glass_palette(7, "diverging", "dark")
#> [1] "#F7A970" "#C87E51" "#8C5E48" "#444956" "#4B6D9A" "#679BD2" "#98D6FF"
```
