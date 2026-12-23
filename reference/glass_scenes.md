# Named wallpaper scenes

The adaptive design starts with a neutral canvas. Choose a scene for a
colored backdrop. `daylight` uses the browser's local time. `seasonal`
and `southern` follow the meteorological seasons in the northern and
southern hemispheres. `procedural` is a three-color mesh. Customize
placement, colors or a photo with
[`glass_wallpaper()`](https://ericrayanderson.github.io/shinyglass/reference/glass_wallpaper.md).

## Usage

``` r
glass_scenes()
```

## Value

A named character vector: names are scene ids, values are labels.

## See also

[`glass_scene_input()`](https://ericrayanderson.github.io/shinyglass/reference/glass_scene_input.md),
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)

Other glass tokens:
[`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md),
[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md),
[`glass_token_pack()`](https://ericrayanderson.github.io/shinyglass/reference/glass_token_pack.md)

## Examples

``` r
names(glass_scenes())
#>  [1] "default"    "tahoe"      "dusk"       "mesh"       "aurora"    
#>  [6] "harbor"     "grove"      "daylight"   "seasonal"   "southern"  
#> [11] "procedural"
glass_scenes()[["aurora"]]
#> [1] "Aurora veil"
```
