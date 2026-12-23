#' Render a Shiny plot that follows the page appearance
#'
#' Replace [shiny::renderPlot()] with `render_glass_plot()` in an app
#' using [shinyglass::glass_app()]. Keep the original plot expression and
#' [shiny::plotOutput()]. The expression can draw with base graphics or
#' return a ggplot2 plot. Return a ggplot directly so Shiny can still
#' compute click coordinates and alternative text.
#'
#' The renderer reads the page appearance from the current session even
#' inside a module. Setting `preset` to a fixed value disables that dependency.
#' It changes base plotting colors only on the active graphics device.
#' Explicit layer colors and mapped scales keep their values. For default
#' ggplot2 points and lines that follow the appearance, use ggplot2 4.0
#' or later. Earlier versions require an explicit layer color.
#'
#' If you add [shiny::bindCache()], include all reactive inputs used by the
#' plot in the cache key, including `input$glass_resolved_preset` for a
#' plot that follows the appearance. In a module, read it from the root
#' session. For private data, use `cache = "session"`.
#'
#' @param expr A base plot expression or a ggplot object.
#' @param width,height,res,...,alt,env,quoted,execOnResize,outputArgs
#'   Arguments passed through with the same meaning as [shiny::renderPlot()].
#' @param preset `NULL` to follow the active session, or `"light"` or
#'   `"dark"` to pin the appearance. Outside a session the default is light.
#' @param surface `"opaque"` for a solid background, or `"clear"` for a
#'   transparent one. An explicit device background can still show through.
#' @param bg The initial background of Shiny's graphics device.
#' @return A render function suitable for a Shiny output slot.
#' @seealso [save_glass_plot()], [shinyglass::glass_plot_colors()]
#' @examples
#' ui <- shiny::fluidPage(shiny::plotOutput("speed"))
#' server <- function(input, output, session) {
#'   output$speed <- render_glass_plot({
#'     plot(cars, pch = 19)
#'   }, alt = "Stopping distances increase with vehicle speed.")
#' }
#' app <- shinyglass::glass_app(ui, server)
#' @export
render_glass_plot <- function(expr, width = "auto", height = "auto", res = 72, ...,
                              alt = NA, env = parent.frame(), quoted = FALSE,
                              execOnResize = FALSE, outputArgs = list(),
                              preset = NULL, surface = c("opaque", "clear"),
                              bg = "transparent") {
  draw <- shiny::exprToFunction(expr, env = env, quoted = quoted)
  surface <- match.arg(surface)
  renderer <- shiny::renderPlot({
    .draw_plot(draw, .plot_colors(preset, surface))
  }, width = width, height = height, res = res, ..., alt = alt,
  execOnResize = execOnResize, outputArgs = outputArgs, bg = bg)
  # Shiny sees our shared wrapper as the plot expression. Include the
  # caller's code so plots with a common cache key cannot exchange images.
  attr(renderer, "cacheHint") <- list(
    renderer = "shinyglassviz", userExpr = body(draw), res = res,
    preset = substitute(preset), surface = surface, bg = substitute(bg),
    alt = substitute(alt)
  )
  renderer
}

.plot_colors <- function(preset, surface) {
  if (is.null(preset)) {
    session <- shiny::getDefaultReactiveDomain()
    if (!is.null(session)) {
      if (is.function(session$rootScope)) session <- session$rootScope()
      preset <- shinyglass::glass_resolved_preset(session$input)
    }
  }
  shinyglass::glass_plot_colors(preset = preset, surface = surface)
}

.draw_plot <- function(draw, colors) {
  # Save only the color parameters. Shiny needs the resulting coordinate
  # system, device size and margins to translate pointer events.
  device <- grDevices::dev.cur()
  ink <- colors$ink
  bg <- if (colors$surface == "opaque") colors$paper else "transparent"
  # Setting fg also sets col. Read both before changing either one.
  previous <- graphics::par(c("bg", "fg", "col", "col.axis", "col.main", "col.sub", "col.lab"))
  graphics::par(bg = bg, fg = ink, col = ink, col.axis = ink, col.main = ink,
                col.sub = ink, col.lab = ink)
  on.exit({
    if (identical(grDevices::dev.cur(), device)) graphics::par(previous)
  }, add = TRUE)
  result <- withVisible(draw())
  if (result$visible && inherits(result$value, "ggplot")) {
    return(.apply_colors(result$value, colors))
  }
  invisible(result$value)
}

.apply_colors <- function(plot, colors) {
  if (!requireNamespace("ggplot2", quietly = TRUE)) {
    stop("Install ggplot2 to render a ggplot.", call. = FALSE)
  }
  # A partial theme leaves layout, labels, type sizes, scales and legend
  # position with the author of the plot.
  source <- shinyglass::theme_glass(colors$preset, surface = colors$surface)
  text <- ggplot2::element_text(colour = colors$ink)
  theme <- list(
    text = text, plot.title = text, plot.subtitle = text, plot.caption = text,
    axis.title = text, axis.text = text, legend.title = text, legend.text = text,
    strip.text = text, strip.background = source$plot.background,
    axis.ticks = ggplot2::element_line(colour = colors$ink),
    panel.background = source$panel.background, plot.background = source$plot.background,
    panel.grid.major = source$panel.grid.major, panel.grid.minor = source$panel.grid.minor,
    legend.key = source$legend.key, legend.background = source$legend.background
  )
  if (!is.null(source$geom)) theme$geom <- source$geom
  plot + do.call(ggplot2::theme, theme)
}
