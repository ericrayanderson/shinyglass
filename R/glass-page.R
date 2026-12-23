#' One-call glass page
#'
#' Wraps [shiny::fluidPage()] with [glass_theme()]. For an existing
#' app keep the original UI and use [glass_app()] to launch it instead.
#' Opt in to a row of appearance controls with `controls = TRUE`. Use
#' [observe_glass()] if the server also needs to respond to the controls.
#'
#' @param ... UI elements passed to [shiny::fluidPage()].
#' @param title Optional page title ([shiny::titlePanel()]).
#' @param design,preset,intensity,persist,scene,wallpaper,plot_surface,flatten,refraction,morph,press,scroll_edge,minimize_tabs,icon_style,floating_sidebar
#'   Forwarded to [glass_theme()]. `preset` is `"light"`, `"dark"`, or
#'   `"auto"` (default `"auto"`). `intensity` is numeric from `0` (Ultra
#'   Clear) to `1` (Tinted), default `0.5`. Persistence defaults to `FALSE`
#'   here. `floating_sidebar` stays off unless you opt in.
#' @param controls `TRUE` for the control row (toggle, intensity,
#'   accent), `FALSE` (default) for none, or a character vector subset of
#'   `"toggle"`, `"intensity"`, `"accent"`.
#' @param theme Optional pre-built [glass_theme()] object. When `NULL`, one is
#'   created from the arguments above.
#'
#' @return A Shiny UI tag list suitable as `shinyApp(ui = ...)`.
#' @seealso [shinyglass], [glass_theme()], [observe_glass()],
#'   [glass_intensity_slider()]
#' @family glass themes
#' @export
#'
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   library(shinyglass)
#'
#'   ui <- glass_page(
#'     title = "Hello, glass",
#'     plotOutput("plot")
#'   )
#'   server <- function(input, output, session) {
#'     output$plot <- renderPlot(plot(1:10), bg = "transparent")
#'   }
#'   shinyApp(ui, server)
#' }
glass_page <- function(
    ...,
    title = NULL,
    preset = "auto",
    intensity = 0.5,
    persist = FALSE,
    scene = "default",
    wallpaper = NULL,
    plot_surface = if (design == "classic") "clear" else "opaque",
    flatten = FALSE,
    refraction = TRUE,
    morph = TRUE,
    press = TRUE,
    scroll_edge = TRUE,
    minimize_tabs = TRUE,
    icon_style = c("clear", "color", "all"),
    floating_sidebar = FALSE,
    controls = FALSE,
    theme = NULL,
    design = c("adaptive", "classic", "minimal")) {
  design <- match.arg(design)
  icon_style <- match.arg(icon_style)
  if (is.null(theme)) {
    theme <- glass_theme(
      design = design,
      preset = preset,
      intensity = intensity,
      persist = persist,
      scene = scene,
      wallpaper = wallpaper,
      plot_surface = plot_surface,
      flatten = flatten,
      refraction = refraction,
      morph = morph,
      press = press,
      scroll_edge = scroll_edge,
      minimize_tabs = minimize_tabs,
      icon_style = icon_style,
      floating_sidebar = floating_sidebar
    )
  }

  which <- if (isTRUE(controls)) {
    c("toggle", "intensity", "accent")
  } else if (is.character(controls)) {
    controls
  } else {
    character()
  }

  ctrl <- NULL
  if (length(which)) {
    pieces <- list()
    if ("toggle" %in% which) {
      pieces <- c(pieces, list(glass_theme_toggle(selected = preset)))
    }
    if ("intensity" %in% which) {
      pieces <- c(pieces, list(glass_intensity_slider(value = intensity)))
    }
    if ("accent" %in% which) {
      pieces <- c(pieces, list(glass_accent_input()))
    }
    ctrl <- htmltools::div(class = "glass-page-controls", pieces)
  }

  shiny::fluidPage(
    theme = theme,
    if (!is.null(title)) shiny::titlePanel(title),
    ctrl,
    ...
  )
}

#' Observe the appearance controls on a glass page
#'
#' Register the three observers for the optional control row in [glass_page()].
#' Each ID defaults to the one used by the page.
#'
#' * [observe_glass_theme_toggle()] follows the appearance toggle.
#' * [observe_glass_intensity()] follows the intensity slider.
#' * [observe_glass_accent()] follows the selected color.
#'
#' @param input,session Shiny server `input` and `session` objects.
#' @param toggle_id Input ID of the appearance toggle.
#' @param intensity_id Input ID of the intensity slider.
#' @param accent_id Input ID of the accent selector.
#'
#' @return `NULL`, invisibly.
#' @seealso [glass_page()], [update_glass_theme()]
#' @concept glass controls
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   ui <- glass_page(title = "Hello, glass", controls = TRUE, plotOutput("plot"))
#'   server <- function(input, output, session) {
#'     observe_glass(input, session)
#'     output$plot <- renderPlot(plot(1:10), bg = "transparent")
#'   }
#'   shinyApp(ui, server)
#' }
#' @export
observe_glass <- function(
    input,
    session,
    toggle_id = "glass_toggle",
    intensity_id = "glass_intensity",
    accent_id = "glass_accent") {
  observe_glass_theme_toggle(input, session, inputId = toggle_id)
  observe_glass_intensity(input, session, inputId = intensity_id)
  observe_glass_accent(input, session, inputId = accent_id)
  invisible(NULL)
}
