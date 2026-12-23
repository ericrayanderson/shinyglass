# Organize theme settings and choose local materials

Use groups to organize a reusable configuration. All settings use the
names and validation of
[`glass_theme()`](https://ericrayanderson.github.io/shinyglass/reference/glass_theme.md).
Pass the result as `config` to
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
or use `do.call(glass_theme, config)`. A name may appear once.

## Usage

``` r
glass_config(
  appearance = list(),
  materials = list(),
  motion = list(),
  accessibility = list(),
  ...
)

glass_surface(
  ...,
  material = c("content", "canvas", "subtle", "regular", "clear", "elevated",
    "prominent", "solid", "plain"),
  class = NULL
)
```

## Arguments

- appearance, materials, motion, accessibility:

  Named lists of theme options.

- ...:

  Additional named options, or children of a surface.

- material:

  Surface role. `plain` removes glass from a component tree.

- class:

  Optional additional CSS classes.

## Value

A named configuration list or a div containing the children.

## Examples

``` r
cfg <- glass_config(appearance = list(preset = "auto"), motion = list(motion = FALSE))
glass_surface("A quiet workspace", material = "content")
#> <div class="sg-surface" data-sg-material="content" data-glass-no-refract="true">A quiet workspace</div>
```
