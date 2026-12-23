#' Organize theme settings and choose local materials
#'
#' Use groups to organize a reusable configuration. All settings use the
#' names and validation of [glass_theme()]. Pass the result as `config` to
#' [glass()] or use `do.call(glass_theme, config)`. A name may appear once.
#'
#' @param appearance,materials,motion,accessibility Named lists of theme options.
#' @param ... Additional named options, or children of a surface.
#' @param material Surface role. `plain` removes glass from a component tree.
#' @param class Optional additional CSS classes.
#' @return A named configuration list or a div containing the children.
#' @examples
#' cfg <- glass_config(appearance = list(preset = "auto"), motion = list(motion = FALSE))
#' glass_surface("A quiet workspace", material = "content")
#' @export
glass_config <- function(appearance = list(), materials = list(), motion = list(),
                         accessibility = list(), ...) {
  groups <- list(appearance, materials, motion, accessibility, list(...))
  if (!all(vapply(groups, is.list, logical(1)))) stop("Each group must be a named list.")
  args <- do.call(c, groups)
  if (is.null(args)) return(list())
  .glass_merge(list(), args)
}

#' @rdname glass_config
#' @export
glass_surface <- function(..., material = c("content", "canvas", "subtle", "regular",
                                           "clear", "elevated", "prominent", "solid", "plain"),
                          class = NULL) {
  role <- match.arg(material)
  htmltools::tags$div(
    class = paste(c("sg-surface", class), collapse = " "),
    `data-sg-material` = role,
    `data-glass-no-refract` = if (role %in% c("plain", "solid", "content", "canvas", "subtle")) "true",
    ...
  )
}
