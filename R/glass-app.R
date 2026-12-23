#' Launch an existing Shiny app with glass
#'
#' Replace `shinyApp` with `shinyglass::glass_app` in the last line of an
#' app. The UI can be a page or a function. All six positional arguments
#' have the same meaning as in [shiny::shinyApp()]. Existing IDs, server
#' logic, launch options and bookmarking are passed through. No glass
#' observer, new input, or package attachment is required.
#'
#' If a framework starts the app for you, apply [glass()] to the page at
#' its return point instead. Do not combine both routes.
#'
#' @param ui A Shiny page or a UI function taking an HTTP request.
#' @param server The original Shiny server function.
#' @param onStart An optional startup function.
#' @param options Named launch options for [shiny::runApp()].
#' @param uiPattern A regular expression matching request paths for this UI.
#' @param enableBookmarking The app's bookmark store (URL, server or disabled).
#'   Keep the default to honor the current Shiny setting.
#' @inheritParams glass
#' @return A Shiny app object.
#' @examples
#' ui <- shiny::fluidPage(shiny::numericInput("n", "Count", 1))
#' server <- function(input, output, session) {}
#' app <- glass_app(ui, server)
#' @export
glass_app <- function(ui, server, onStart = NULL, options = list(), uiPattern = "/",
                      enableBookmarking = NULL, ...,
                      config = getOption("shinyglass.defaults", list()),
                      strategy = c("auto", "theme", "overlay", "static")) {
  page <- glass(ui, ..., config = config, strategy = match.arg(strategy))
  shiny::shinyApp(page, server, onStart = onStart, options = options,
                  uiPattern = uiPattern, enableBookmarking = enableBookmarking)
}
