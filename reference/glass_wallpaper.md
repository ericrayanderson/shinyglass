# Tune a photo or generate a repeatable color mesh

Pass this to the `wallpaper` argument of
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md),
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
or
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).
Omit the image for a mesh. The mesh uses only CSS gradients. Its seed
affects placement without touching the R random number generator. Photos
load in the browser and may require a matching content security policy.
Check text contrast over custom images.

## Usage

``` r
glass_wallpaper(
  image = NULL,
  blur = NULL,
  brightness = NULL,
  colors = NULL,
  seed = 42L
)
```

## Arguments

- image:

  A site-relative path beginning with `./` or `/`, an HTTP or HTTPS URL,
  or an image data URI. Use `NULL` to generate a mesh.

- blur:

  Blur in CSS pixels from 0 to 80. Defaults to 48 for a photo and 0 for
  a mesh.

- brightness:

  Multiplier from 0.4 to 1.6. The defaults are 0.92 for photos and 1 for
  a mesh.

- colors:

  Three six-digit hex colors for a generated mesh.

- seed:

  Integer from 0 to 1,000,000 for repeatable placement.

## Value

A wallpaper setting for one page.

## Examples

``` r
look <- glass_wallpaper(colors = c("#128AB4", "#B190EE", "#37A572"), seed = 17)
glass(shiny::fluidPage("Forecast"), wallpaper = look)
#> <div class="container-fluid">Forecast</div>
glass_wallpaper("./lake.png", blur = 20, brightness = 0.85)
#> $image
#> [1] "./lake.png"
#> 
#> $tokens
#> $tokens$`--glass-wallpaper-blur`
#> [1] "20px"
#> 
#> $tokens$`--glass-wallpaper-brightness`
#> [1] "0.85"
#> 
#> 
#> attr(,"class")
#> [1] "shinyglass_wallpaper"
```
