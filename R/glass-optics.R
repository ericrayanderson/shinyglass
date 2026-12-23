#' Add a local lens with optional image lighting
#'
#' A lens draws its edge and reflection behind regular HTML content. Use one
#' lens for a group of controls. Nested lenses share the outer material.
#' Default rendering uses the page backdrop where supported. An optional
#' decorative image supplies local color and contrast. The experimental
#' WebGL renderer draws only that image, never the text or page contents.
#'
#' @param ... UI elements in the foreground.
#' @param profile Physical appearance. Thin suppresses color separation.
#'   Deep has a wider rim. Crystal increases color separation.
#' @param image Optional image URL. Prefer a same-origin file in `www/`.
#'   Images are decorative and must contain no essential information.
#' @param renderer Use `"webgl"` with an image to opt into the experimental
#'   shader. Falls back to CSS when unavailable, restricted or on low power.
#' @param class Additional classes on the lens.
#' @return An HTML container. Image processing is loaded only for image lenses.
#' @examples
#' glass_lens(shiny::actionButton("save", "Save"), profile = "thin")
#' @export
glass_lens <- function(..., profile = c("regular", "thin", "deep", "crystal"),
                       image = NULL, renderer = c("auto", "webgl"), class = NULL) {
  profile <- match.arg(profile)
  renderer <- match.arg(renderer)
  if (!is.null(image) && (!is.character(image) || length(image) != 1L ||
                          is.na(image) || !nzchar(trimws(image)))) {
    stop("`image` must be a nonempty image URL.", call. = FALSE)
  }
  if (is.null(image) && renderer == "webgl") {
    stop("`renderer = 'webgl'` requires an image.", call. = FALSE)
  }
  layer <- if (!is.null(image)) {
    htmltools::tagList(
      htmltools::htmlDependency(
        name = "shinyglass-lens",
        version = as.character(utils::packageVersion("shinyglass")),
        src = system.file("js", "min", "lens", package = "shinyglass"),
        script = "glass-lens.js", all_files = TRUE
      ),
      htmltools::tags$img(class = "sg-environment", src = image, alt = "",
                          loading = "lazy", decoding = "async"),
      htmltools::tags$canvas(class = "sg-reflection", `aria-hidden` = "true")
    )
  }
  htmltools::div(
    class = paste(c("sg-surface sg-lens", class), collapse = " "),
    `data-sg-material` = "regular", `data-sg-lens` = profile,
    `data-sg-image` = if (!is.null(image)) renderer,
    layer, ...
  )
}
