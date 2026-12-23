#' Save a plot with a solid, appearance-aware background
#'
#' Use the same expression as [render_glass_plot()]. A temporary file
#' is rendered first. A failed plot or an existing destination leaves
#' other files alone. To use this inside [shiny::downloadHandler()], pass
#' the format explicitly because Shiny can supply an extensionless path.
#'
#' @param file Path to a new file in an existing directory.
#' @param expr A base plotting expression or ggplot object.
#' @param width,height Width and height in inches.
#' @param res PNG resolution in pixels per inch.
#' @param format `"png"`, `"pdf"` or `"svg"`. Inferred from the extension
#'   when omitted. SVG requires Cairo graphics support.
#' @param preset `NULL` to use the session appearance, or `"light"` or
#'   `"dark"` for a fixed appearance. Defaults to light outside Shiny.
#' @param env,quoted Evaluation environment and whether `expr` is quoted.
#' @return The supplied file path, invisibly.
#' @examples
#' path <- tempfile(fileext = ".pdf")
#' save_glass_plot(path, plot(cars, pch = 19), preset = "dark")
#' unlink(path)
#' @export
save_glass_plot <- function(file, expr, width = 7, height = 4.5, res = 144,
                            format = NULL, preset = NULL, env = parent.frame(),
                            quoted = FALSE) {
  if (!is.character(file) || length(file) != 1L || is.na(file) || !nzchar(file) ||
      !dir.exists(dirname(file)) || file.exists(file)) {
    stop("Choose a new file in an existing directory.", call. = FALSE)
  }
  if (is.null(format)) format <- tolower(tools::file_ext(file))
  if (!is.character(format) || length(format) != 1L || !format %in% c("png", "pdf", "svg")) {
    stop("Choose a PNG, PDF or SVG file, or specify format.", call. = FALSE)
  }
  positive <- function(x) is.numeric(x) && length(x) == 1L && is.finite(x) && x > 0
  if (!all(vapply(list(width, height, res), positive, logical(1)))) {
    stop("Use positive finite dimensions and resolution.", call. = FALSE)
  }
  draw <- shiny::exprToFunction(expr, env = env, quoted = quoted)
  colors <- .plot_colors(preset, "opaque")
  temp <- tempfile(fileext = paste0(".", format))
  on.exit(unlink(temp), add = TRUE)
  .write_plot(temp, draw, format, width, height, res, colors)
  if (!file.copy(temp, file, overwrite = FALSE, copy.mode = FALSE)) {
    stop("Could not save the plot. Choose a new writable path.", call. = FALSE)
  }
  invisible(file)
}

.write_plot <- function(path, draw, format, width, height, res, colors) {
  switch(format,
    png = grDevices::png(path, width, height, units = "in", res = res, bg = colors$paper),
    pdf = if (capabilities("cairo")) {
      grDevices::cairo_pdf(path, width, height, bg = colors$paper)
    } else {
      grDevices::pdf(path, width, height, bg = colors$paper, useDingbats = FALSE)
    },
    svg = {
      if (!capabilities("cairo")) stop("SVG export requires Cairo graphics support.")
      grDevices::svg(path, width, height, bg = colors$paper)
    }
  )
  device <- grDevices::dev.cur()
  on.exit({
    if (device %in% grDevices::dev.list()) grDevices::dev.off(device)
  }, add = TRUE)
  plot <- withVisible(.draw_plot(draw, colors))
  if (plot$visible && inherits(plot$value, "ggplot")) print(plot$value)
  invisible(NULL)
}
