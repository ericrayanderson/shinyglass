#' Adapt a page to touch and small screens
#'
#' Adaptive themes already include automatic navigation and sidebar sheets.
#' To customize them, place this once inside a page, for example in `page_navbar(header = glass_mobile())`.
#' At phone widths a simple navbar or [glass_navigation_stack()] becomes a
#' bottom bar. Menus, custom links and controls retain the original navigation.
#' A collapsible bslib sidebar can open as a bottom sheet. All inputs keep
#' their original IDs, bindings and values. Swipe gestures and short vibration
#' feedback require an explicit opt-in and are enhancements only.
#'
#' @param title Optional large heading that contracts as content scrolls.
#' @param navigation Use the bottom bar automatically for two to five panels,
#'   allow a scrollable bottom bar for longer lists, or keep tabs inline.
#' @param sidebar Use a sheet on supported phones or keep the original layout.
#' @param swipe Enable horizontal navigation on unoccupied panel areas.
#' @param haptics Request a short vibration for taps on supported devices.
#' @param sticky Pin the first [glass_toolbar()] when scrolling.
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
                         haptics = FALSE, sticky = TRUE) {
  flags <- list(swipe, haptics, sticky)
  if (!all(vapply(flags, function(x) is.logical(x) && length(x) == 1L && !is.na(x),
                  logical(1)))) stop("Mobile switches must be TRUE or FALSE.", call. = FALSE)
  htmltools::tagList(
    .glass_mobile_dependency(),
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
