# Default CSS variable pack for a preset

Values that
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
compiles into `[data-glass-preset]`. Use as a starting point for
[`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md)
overrides.

## Usage

``` r
glass_token_pack(preset = c("light", "dark"))
```

## Arguments

- preset:

  `"light"` or `"dark"`.

## Value

A named list of CSS custom properties (names include `--`).

## See also

[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md),
[`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md)

Other glass tokens:
[`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md),
[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md),
[`glass_scenes()`](https://ericrayanderson.github.io/shinyglass/reference/glass_scenes.md)

## Examples

``` r
names(glass_token_pack("light"))
#>  [1] "--glass-blur"               "--glass-saturate"          
#>  [3] "--glass-radius"             "--glass-intensity"         
#>  [5] "--glass-refract-a"          "--glass-refract-b"         
#>  [7] "--glass-refract-brightness" "--glass-refract-contrast"  
#>  [9] "--glass-bg"                 "--glass-bg-hover"          
#> [11] "--glass-bg-content"         "--glass-border"            
#> [13] "--glass-border-outer"       "--glass-shadow"            
#> [15] "--glass-elevated-shadow"    "--glass-highlight"         
#> [17] "--glass-specular"           "--glass-lip"               
#> [19] "--glass-stroke-side"        "--glass-body-bg"           
#> [21] "--glass-body-color"         "--glass-menu-bg"           
#> [23] "--glass-menu-color"         "--glass-page-bg"           
#> [25] "--glass-orb-1"              "--glass-orb-2"             
#> [27] "--glass-orb-3"              "--glass-wallpaper-wash"    
#> [29] "--glass-plot-panel"         "--glass-ior"               
#> [31] "--glass-refraction-scale"   "--glass-dispersion"        
#> [33] "--glass-diffusion"          "--glass-specular-top"      
#> [35] "--glass-specular-bottom"    "--glass-edge"              
#> [37] "--glass-press-scale"        "--glass-scroll-edge-fade"  
#> [39] "--glass-minimize-scale"     "--glass-icon-clear"        
#> [41] "--glass-bg-content-hover"   "--glass-rim"               
#> [43] "--glass-edge-sheen"         "--glass-stroke-tb"         
#> [45] "--glass-inner-glow"         "--glass-sheen-end"         
#> [47] "--glass-fill-sheen-end"     "--glass-edge-span"         
#> [49] "--glass-table-scrim"        "--glass-table-stripe"      
glass_token_pack("dark")[["--glass-body-color"]]
#> [1] "#f5f5f7"
```
