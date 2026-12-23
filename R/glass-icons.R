#' Small line icons for controls and navigation
#'
#' The package draws its own paths on a 24 unit grid. Icons inherit the text
#' color and scale with the surrounding font. Use visible labels wherever
#' possible. A decorative icon next to a text label needs no accessible name.
#'
#' @param name One of the names returned by `glass_icon_names()`.
#' @param label Optional accessible name when the image stands alone. A blank
#'   label makes the icon decorative.
#' @param size Icon size in em units.
#' @return An inline SVG tag, or a character vector of available names.
#' @examples
#' glass_icon_names()
#' shiny::actionButton("go", "Search", icon = glass_icon("search"))
#' @export
glass_icon <- function(name, label = NULL, size = 1.2) {
  paths <- .glass_icons()
  if (!is.character(name) || length(name) != 1L || !name %in% names(paths)) {
    stop("Select an icon from glass_icon_names().", call. = FALSE)
  }
  if (!is.null(label)) {
    if (!is.character(label) || length(label) != 1L || is.na(label)) {
      stop("Supply one text label or NULL for a decorative icon.", call. = FALSE)
    }
    if (!nzchar(trimws(label))) label <- NULL
  }
  if (!is.numeric(size) || length(size) != 1L || !is.finite(size) || size <= 0) {
    stop("Use a positive icon size.", call. = FALSE)
  }
  dim <- paste0(format(size, trim = TRUE, decimal.mark = "."), "em")
  htmltools::tags$svg(
    class = "sg-icon", viewBox = "0 0 24 24", width = dim, height = dim,
    focusable = "false", fill = "none", stroke = "currentColor",
    `stroke-linecap` = "round", `stroke-linejoin` = "round",
    `stroke-width` = if (name == "more") "3.5" else "1.9",
    `aria-hidden` = if (is.null(label)) "true",
    role = if (!is.null(label)) "img", `aria-label` = label,
    htmltools::tags$path(d = paths[[name]])
  )
}

#' @rdname glass_icon
#' @export
glass_icon_names <- function() names(.glass_icons())

.glass_icons <- local({
  paths <- NULL
  function() {
    if (is.null(paths)) {
      file <- system.file("icons", "outline.json", package = "shinyglass", mustWork = TRUE)
      paths <<- jsonlite::read_json(file)
    }
    paths
  }
})
