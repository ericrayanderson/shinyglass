# iOS system accent colors

Named hex colors matching iOS Settings wells: blue, purple, pink,
orange, green, and teal.

## Usage

``` r
glass_system_colors()
```

## Value

A named character vector of `#RRGGBB` colors.

## See also

[`glass_accent_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_accent_input.md)

## Examples

``` r
glass_system_colors()
#>      blue    purple      pink    orange     green      teal 
#> "#007AFF" "#AF52DE" "#FF2D55" "#FF9500" "#34C759" "#64D2FF" 
glass_system_colors()[["blue"]]
#> [1] "#007AFF"
```
