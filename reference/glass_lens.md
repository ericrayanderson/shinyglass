# Add a local lens with optional image lighting

A lens draws its edge and reflection behind regular HTML content. Use
one lens for a group of controls. Nested lenses share the outer
material. Default rendering uses the page backdrop where supported. An
optional decorative image supplies local color and contrast. The
experimental WebGL renderer draws only that image, never the text or
page contents.

## Usage

``` r
glass_lens(
  ...,
  profile = c("regular", "thin", "deep", "crystal"),
  image = NULL,
  renderer = c("auto", "webgl"),
  class = NULL
)
```

## Arguments

- ...:

  UI elements in the foreground.

- profile:

  Physical appearance. Thin suppresses color separation. Deep has a
  wider rim. Crystal increases color separation.

- image:

  Optional image URL. Prefer a same-origin file in `www/`. Images are
  decorative and must contain no essential information.

- renderer:

  Use `"webgl"` with an image to opt into the experimental shader. Falls
  back to CSS when unavailable, restricted or on low power.

- class:

  Additional classes on the lens.

## Value

An HTML container. Image processing is loaded only for image lenses.

## Examples

``` r
glass_lens(shiny::actionButton("save", "Save"), profile = "thin")
#> <div class="sg-surface sg-lens" data-sg-material="regular" data-sg-lens="thin">
#>   <button id="save" type="button" class="btn btn-default action-button"><span class="action-label">Save</span></button>
#> </div>
```
