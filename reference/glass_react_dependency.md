# HTML dependency for the shinyreact components

[`shinyreact::page_react()`](https://posit-dev.github.io/shinyreact/r/reference/page_react.html)
serves `www/ui.js` as an ES module. The matching shinyglass module is
`inst/js/shinyglass-react.js`.

## Usage

``` r
glass_react_dependency()
```

## Value

An
[`htmltools::htmlDependency()`](https://rstudio.github.io/htmltools/reference/htmlDependency.html).

## Details

Each named export is also available on `window.shinyglass`.

- Use `GlassPage`, `GlassMain` and `GlassSidebar` for page layout.

- Group content with `GlassSurface`, `GlassCard` and `GlassStack`.

- Set type with `GlassTitle` and `GlassMuted`.

- Add actions with `GlassButton`, `GlassRange` and
  `GlassIntensitySlider`.

- Read the active theme with the `useGlassTheme` hook.

The hook exposes the accessibility preferences for motion, contrast,
transparency and forced colors. It also reports the current settings for
materials, motion, navigation and icons. For example, check
`reducedMotion` before animating a custom control. In a function
component, read just the fields you need.

    const {
      mode, preset, scene, material, intensity,
      reducedTransparency, increasedContrast, forcedColors, reducedMotion,
      refraction, refractionSupport, morph, press,
      scrollEdge, minimizeTabs, iconStyle, floatingSidebar
    } = window.shinyglass.useGlassTheme()

Components share the React instance at `window.shinyreact.React`. Their
classes, such as `.glass-page` and `.glass-surface`, use the color, blur
and radius values defined by
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).

With
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
the theme loads before the app module. The app can read
`window.shinyglass` at the top of `www/ui.js`.

Use
[`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md)
to include the same module on a
[`shinyreact::page_react_html()`](https://posit-dev.github.io/shinyreact/r/reference/page_react_html.html)
page. Classic Shiny pages using
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md)
skip the React module.

The R package serves this module at a versioned URL. Use the global
variable in `www/ui.js` to keep the same code across package versions.
The standalone npm package distributes the CSS for static sites.

## See also

[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
[`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md)

Other shinyreact glass:
[`glass_page_react()`](https://ericrayanderson.github.io/shinyglass/reference/glass_page_react.md),
[`glass_theme_dependencies()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme_dependencies.md)

## Examples

``` r
dep <- glass_react_dependency()
dep$name
#> [1] "shinyglass-react"
```
