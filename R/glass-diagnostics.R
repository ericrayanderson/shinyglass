#' Inspect a running app in the browser
#'
#' Add an optional diagnostics button to a development UI. Open it to
#' inspect the active theme, browse computed CSS tokens, check a sample
#' of visible controls or measure frame intervals while using the app.
#' The button works without a server observer. Leave it out of the UI
#' to omit its scripts and styles.
#'
#' The checks highlight possible problems for manual review. They do
#' not establish accessibility conformance. Text over images, gradients
#' and translucent surfaces need separate testing on rendered pixels.
#' Frame intervals include browser and device load. Server time is not
#' measured. Measurements run locally. A downloaded report contains
#' summary counts, appearance choices and timing statistics, with no input
#' values, app text, URLs, CSS values or element identifiers.
#'
#' @param label A nonempty label for the button.
#' @return A button with a shared HTML dependency.
#' @seealso [glass_audit()], [glass_inspect()], [glass_css_tokens()]
#' @examples
#' ui <- shiny::fluidPage(glass_diagnostics(), shiny::textInput("city", "City"))
#' app <- glass_app(ui, function(input, output, session) {})
#' @export
glass_diagnostics <- function(label = "Inspect app") {
  if (!is.character(label) || length(label) != 1L || is.na(label) || !nzchar(trimws(label))) {
    stop("Supply a nonempty button label.", call. = FALSE)
  }
  dep <- htmltools::htmlDependency(
    name = "shinyglass-diagnostics", version = as.character(utils::packageVersion("shinyglass")),
    src = system.file("js", "min", package = "shinyglass"),
    script = "glass-diagnostics.js", stylesheet = "glass-diagnostics.css", all_files = FALSE
  )
  htmltools::tags$button(dep, type = "button", class = "btn btn-default",
    `data-sg-inspect` = "true", `aria-haspopup` = "dialog", label)
}
