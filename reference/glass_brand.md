# Derive an accent and check text contrast

Use a brand hex color or the path to a local PNG logo. Logo extraction
groups similar colors and favors frequent saturated pixels over neutral
backgrounds. Inspect the result before using a brand color. The text
variant is adjusted towards black or white for the requested background.
Ratios apply to the exact solid color pair, not to arbitrary images.

## Usage

``` r
glass_brand(source, background = "#FFFFFF", ratio = 4.5)
```

## Arguments

- source:

  Six-digit hex color or a PNG file name.

- background:

  Six-digit hex paper color.

- ratio:

  Minimum contrast ratio between text and background.

## Value

A named list with the original accent, on-accent ink, text color,
background, measured ratio and an ordered series of tints.

## Examples

``` r
glass_brand("#007AFF")
#> $primary
#> [1] "#007AFF"
#> 
#> $on_primary
#> [1] "#000000"
#> 
#> $text
#> [1] "#0072EF"
#> 
#> $background
#> [1] "#FFFFFF"
#> 
#> $ratio
#> [1] 4.512903
#> 
#> $tints
#> [1] "#FFFFFF" "#CCE3FC" "#99C7F9" "#66AAF5" "#338EF2" "#0072EF"
#> 
```
