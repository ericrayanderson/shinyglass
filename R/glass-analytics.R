#' Data palettes and chart scales
#'
#' Use categorical colors for independent series, sequential colors for
#' ordered measurements and diverging colors for departures from a midpoint.
#' The accessible palette uses the Okabe and Ito color set with a contrasting
#' neutral. Repeat the series names, line types or shapes in the visualization
#' so that interpretation does not rely solely on hue.
#'
#' @param n Number of colors. Discrete sets have at most eight.
#' @param type Palette family.
#' @param preset,input Explicit appearance or the Shiny input with resolved mode.
#' @param reverse Reverse the scale.
#' @param ... Passed to the corresponding ggplot2 scale.
#' @return A character vector of colors, or a ggplot2 scale.
#' @examples
#' glass_palette(5)
#' glass_palette(7, "diverging", "dark")
#' @export
glass_palette <- function(n = 6, type = c("accessible", "categorical", "sequential", "diverging"),
                          preset = NULL, input = NULL, reverse = FALSE) {
  type <- match.arg(type)
  .glass_assert_flag(reverse, "reverse")
  if (length(n) != 1L || !is.numeric(n) || !is.finite(n) || n < 1 || n > 256 || n != floor(n)) {
    stop("Use an integer from 1 to 256.")
  }
  dark <- glass_plot_colors(preset, input)$preset == "dark"
  ramp <- switch(type,
    accessible = c("#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00",
                   "#56B4E9", if (dark) "#FFFFFF" else "#222222", "#F0E442"),
    categorical = if (dark) c("#74BDFF", "#FF916B", "#48D6AD", "#C5A7FF", "#FFE674",
                               "#F388BF", "#8DE3EF", "#BDC7D2") else
      c("#005CA9", "#AF431D", "#006F57", "#7040B5", "#886300", "#B92272", "#006D88", "#515C6C"),
    sequential = if (dark) c("#37315B", "#365E8F", "#268985", "#76C85B", "#FBE872") else
      c("#E6F5FA", "#93D1DD", "#4593C6", "#22569C", "#142654"),
    diverging = if (dark) c("#F7A970", "#B16942", "#444956", "#4F7FBC", "#98D6FF") else
      c("#9F381D", "#E89F67", "#F0F1F3", "#72B0D7", "#144885"))
  if (type %in% c("accessible", "categorical")) {
    if (n > length(ramp)) stop("Discrete palettes support at most eight categories.")
    out <- ramp[seq_len(n)]
  } else {
    out <- grDevices::colorRampPalette(ramp)(n)
  }
  if (reverse) rev(out) else out
}

#' @rdname glass_palette
#' @export
scale_color_glass <- function(..., type = "accessible", preset = NULL, input = NULL, reverse = FALSE) {
  .glass_scale("colour", type, preset, input, reverse, ...)
}

#' @rdname glass_palette
#' @export
scale_fill_glass <- function(..., type = "accessible", preset = NULL, input = NULL, reverse = FALSE) {
  .glass_scale("fill", type, preset, input, reverse, ...)
}

.glass_scale <- function(aesthetic, type, preset, input, reverse, ...) {
  if (!requireNamespace("ggplot2", quietly = TRUE)) stop("Install ggplot2 to create a scale.")
  if (type %in% c("accessible", "categorical")) {
    cols <- glass_palette(8, type, preset, input, reverse)
    if (aesthetic == "fill") ggplot2::scale_fill_manual(..., values = cols)
    else ggplot2::scale_colour_manual(..., values = cols)
  } else {
    cols <- glass_palette(9, type, preset, input, reverse)
    if (aesthetic == "fill") ggplot2::scale_fill_gradientn(..., colours = cols)
    else ggplot2::scale_colour_gradientn(..., colours = cols)
  }
}

#' Coordinate interactive charts, tables and maps
#'
#' Call inside a render expression with `input = input` for automatic mode
#' updates. For Leaflet maps, use `do.call()` to pass the list to
#' `leaflet::popupOptions`. For `mapgl`, use `mapgl::popup_style` or
#' `mapgl::tooltip_style`.
#' Pass the table theme to `reactable::reactable(theme = ...)`.
#'
#' @param widget A widget produced by `highcharter`, `echarts4r` or `ggiraph`.
#' @param preset,input Explicit appearance or reactive Shiny input.
#' @param engine Map library.
#' @param ... Extra widget settings for the table theme.
#' @return A styled widget, table theme or list of map arguments.
#' @examples
#' glass_map_options("leaflet")
#' glass_map_options("mapgl", preset = "dark")
#' @export
glass_map_options <- function(engine = c("leaflet", "mapgl"), preset = NULL, input = NULL) {
  engine <- match.arg(engine)
  pal <- glass_plot_colors(preset, input)
  if (engine == "leaflet") return(list(className = "sg-map-popup", keepInView = TRUE))
  list(background_color = .glass_paper(pal), background_opacity = 1,
       text_color = pal$ink, border_radius = 14, padding = 12)
}

.glass_paper <- function(pal) .sg_token_packs[[pal$preset]][["--glass-plot-panel"]]

#' @rdname glass_map_options
#' @export
reactable_theme_glass <- function(preset = NULL, input = NULL, ...) {
  if (!requireNamespace("reactable", quietly = TRUE)) stop("Install reactable to style a table.")
  pal <- glass_plot_colors(preset, input, "opaque")
  defaults <- list(color = pal$ink, backgroundColor = .glass_paper(pal),
                   borderColor = pal$grid, highlightColor = pal$grid, cellPadding = "10px 12px",
                   cellStyle = list(fontVariantNumeric = "tabular-nums"))
  do.call(reactable::reactableTheme, utils::modifyList(defaults, list(...)))
}

#' @rdname glass_map_options
#' @export
highcharter_glass <- function(widget, preset = NULL, input = NULL) {
  if (!requireNamespace("highcharter", quietly = TRUE)) stop("Install highcharter to style a chart.")
  pal <- glass_plot_colors(preset, input, "opaque")
  text <- list(color = pal$ink)
  axis <- list(gridLineColor = pal$grid, labels = list(style = text), title = list(style = text))
  highcharter::hc_add_theme(widget, highcharter::hc_theme(
    chart = list(backgroundColor = .glass_paper(pal)), title = list(style = text),
    colors = glass_palette(8, preset = pal$preset),
    tooltip = list(backgroundColor = .glass_paper(pal), style = text, borderRadius = 12),
    legend = list(itemStyle = text), xAxis = axis, yAxis = axis))
}

#' @rdname glass_map_options
#' @export
echarts4r_glass <- function(widget, preset = NULL, input = NULL) {
  if (!requireNamespace("echarts4r", quietly = TRUE)) stop("Install echarts4r to style a chart.")
  pal <- glass_plot_colors(preset, input, "opaque")
  widget <- echarts4r::e_color(widget, glass_palette(8, preset = pal$preset),
                                background = .glass_paper(pal))
  widget <- echarts4r::e_text_style(widget, color = pal$ink)
  echarts4r::e_tooltip(widget, backgroundColor = .glass_paper(pal),
                       textStyle = list(color = pal$ink), borderRadius = 12)
}

#' @rdname glass_map_options
#' @export
ggiraph_glass <- function(widget, preset = NULL, input = NULL) {
  if (!requireNamespace("ggiraph", quietly = TRUE)) stop("Install ggiraph to style a chart.")
  pal <- glass_plot_colors(preset, input, "opaque")
  css <- sprintf("background-color:%s;color:%s;padding:8px 12px;border-radius:12px;",
                 .glass_paper(pal), pal$ink)
  ggiraph::girafe_options(widget, ggiraph::opts_tooltip(css = css))
}
