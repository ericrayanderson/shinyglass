# Reuse appearance settings across Shiny apps

Pass a profile to the `config` argument of
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md)
or
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md).
A profile is an ordinary named list. Explicit app settings take
priority. The built-in profiles respect the device's color scheme unless
they specify a preset. They share a catalog and JSON format with Python.

## Usage

``` r
glass_profiles()

glass_profile(name = "system", ...)

glass_export_profile(profile = glass_profile(), file = NULL)

glass_import_profile(text = NULL, file = NULL)
```

## Arguments

- name:

  A name from `names(glass_profiles())`.

- ...:

  Named settings to override the profile.

- profile:

  A named list of appearance settings.

- file:

  Optional local JSON file to read or write.

- text:

  Profile JSON to read instead of a file (up to 16,384 bytes).

## Value

- `glass_profiles()` returns descriptions indexed by name.

- `glass_profile()` and `glass_import_profile()` return named lists.

- `glass_export_profile()` returns a JSON string.

## Details

Profile files contain validated appearance choices, flags, an optional
six-digit hex accent, and intensity from 0 to 1. Keep server options,
URLs, arbitrary CSS and persistence settings in application code. For
custom CSS properties see
[`glass_export_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_export_tokens.md).

## Examples

``` r
glass_profiles()
#>                                             system 
#>         "System appearance with your app's accent" 
#>                                             studio 
#>    "Compact workspace for dense tables and charts" 
#>                                               calm 
#> "Roomier controls with reduced effects and motion" 
#>                                              ocean 
#>                   "Coastal blue over harbor light" 
#>                                             forest 
#>        "Evergreen controls on a soft green canvas" 
#>                                             orchid 
#>                  "Violet controls over a dusk sky" 
#>                                           midnight 
#>           "Dark workspace with an ice blue accent" 
look <- glass_profile("studio", primary = "#006747")
ui <- glass(shiny::fluidPage("Sales"), config = look)
glass_import_profile(glass_export_profile(look))
#> $density
#> [1] "compact"
#> 
#> $plot_surface
#> [1] "opaque"
#> 
#> $refraction
#> [1] FALSE
#> 
#> $ambient_motion
#> [1] FALSE
#> 
#> $primary
#> [1] "#006747"
#> 
```
