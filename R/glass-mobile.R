#' Adapt a page to touch and small screens
#'
#' Adaptive themes already include automatic navigation and sidebar sheets.
#' To customize them, place this once inside a page, for example in `page_navbar(header = glass_mobile())`.
#' At phone widths a simple navbar or [glass_navigation_stack()] becomes a
#' bottom bar. Menus, custom links and controls retain the original navigation.
#' A collapsible bslib sidebar can open as a bottom sheet. A single
#' top-level [shiny::sidebarLayout()] with a standard sidebar form and
#' main panel gets a Controls button on phones. The original inputs keep
#' their IDs, bindings and values. Changes take effect immediately. Use
#' Close or Escape to dismiss a sheet. On larger sheets, tap the handle
#' or press Enter on it to switch between medium and full heights.
#' Horizontal navigation gestures and vibration are opt-in.
#'
#' @param title Optional large heading that contracts as content scrolls.
#' @param navigation Use the bottom bar automatically for two to five panels,
#'   allow a scrollable bottom bar for longer lists, or keep tabs inline.
#' @param sidebar Use a sheet on supported phones or keep the original layout.
#' @param swipe Enable horizontal navigation on unoccupied panel areas.
#' @param haptics Request a short vibration for taps on supported devices.
#' @param sticky Pin the first [glass_toolbar()] when scrolling.
#' @param installable Link a web app manifest and icons created by
#'   [glass_install_files()]. Requires those files in the app's public
#'   directory. See [glass_project()] for a complete mobile starter.
#' @return Page configuration and an optional heading. Include once per page.
#' @examples
#' bslib::page_fluid(
#'   theme = glass_theme(),
#'   glass_mobile("Weather"),
#'   glass_navigation_stack(bslib::nav_panel("Today", "Clear"),
#'                          bslib::nav_panel("Week", "Cloudy"))
#' )
#' @export
glass_mobile <- function(title = NULL, navigation = c("auto", "bottom", "inline"),
                         sidebar = c("sheet", "inline"), swipe = FALSE,
                         haptics = FALSE, sticky = TRUE, installable = FALSE) {
  flags <- list(swipe, haptics, sticky, installable)
  if (!all(vapply(flags, function(x) is.logical(x) && length(x) == 1L && !is.na(x),
                  logical(1)))) stop("Mobile switches must be TRUE or FALSE.", call. = FALSE)
  htmltools::tagList(
    .glass_mobile_dependency(),
    if (installable) htmltools::tags$head(
      htmltools::tags$link(rel = "manifest", href = "./sg-manifest.webmanifest",
                           crossorigin = "use-credentials"),
      htmltools::tags$link(rel = "apple-touch-icon", href = "./sg-icon-180.png"),
      htmltools::tags$link(rel = "icon", href = "./sg-icon-192.png"),
      htmltools::tags$meta(name = "mobile-web-app-capable", content = "yes"),
      htmltools::tags$script(src = "./sg-install.js", defer = NA)
    ),
    htmltools::div(class = "sg-mobile-options", hidden = NA,
                   `data-navigation` = match.arg(navigation),
                   `data-sidebar` = match.arg(sidebar),
                   `data-swipe` = tolower(swipe),
                   `data-haptics` = tolower(haptics),
                   `data-sticky` = tolower(sticky)),
    if (!is.null(title)) htmltools::tags$h1(class = "sg-heading", title)
  )
}

.glass_mobile_dependency <- function() {
  htmltools::htmlDependency(
    name = "shinyglass-mobile", version = as.character(utils::packageVersion("shinyglass")),
    src = system.file("js", "min", package = "shinyglass"),
    script = "glass-mobile.js", all_files = FALSE
  )
}
