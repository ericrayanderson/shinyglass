# ggplot2 theme that follows glass light/dark ink

Transparent panel and plot backgrounds so the page wallpaper shows
through glass cards. Use `surface = "opaque"` for a solid panel when
dense charts must stay readable. Requires ggplot2 (a Suggests
dependency).

## Usage

``` r
theme_glass(
  preset = NULL,
  base_size = 13,
  input = NULL,
  surface = c("clear", "opaque"),
  ...
)
```

## Arguments

- preset:

  `"light"` or `"dark"`. When `NULL`, uses
  [`glass_resolved_preset()`](https://ericrayanderson.github.io/shinyglass/reference/glass_resolved_preset.md).

- base_size:

  Base font size passed to
  [`ggplot2::theme_minimal()`](https://ggplot2.tidyverse.org/reference/ggtheme.html).

- input:

  Optional Shiny `input`.

- surface:

  `"clear"` or `"opaque"`. See
  [`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md).

- ...:

  Additional
  [`ggplot2::theme()`](https://ggplot2.tidyverse.org/reference/theme.html)
  arguments, applied last.

## Value

A ggplot2 theme object.

## Details

With ggplot2 4.0 or later, default points and lines follow the
appearance. Earlier versions need an explicit color on the layer, such
as `geom_point(colour = glass_plot_colors("dark")$ink)`. The theme
preserves explicit colors and the session's defaults.

## See also

[`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md),
[`plotly_glass()`](https://ericrayanderson.github.io/shinyglass/reference/plotly_glass.md),
[`gt_theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/gt_theme_glass.md)

Other glass plots:
[`dt_options_glass()`](https://ericrayanderson.github.io/shinyglass/reference/dt_options_glass.md),
[`glass_plot_colors()`](https://ericrayanderson.github.io/shinyglass/reference/glass_plot_colors.md),
[`gt_theme_glass()`](https://ericrayanderson.github.io/shinyglass/reference/gt_theme_glass.md),
[`plotly_glass()`](https://ericrayanderson.github.io/shinyglass/reference/plotly_glass.md)

## Examples

``` r
if (requireNamespace("ggplot2", quietly = TRUE)) {
  ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg)) +
    ggplot2::geom_point() +
    theme_glass("light")
}
```
