#' Try a starter app or save its source
#'
#' Call `glass_demo()` for the catalog. Run an app by name or save it to
#' a new file. Each starter uses standard Shiny and bslib controls. Its
#' plain version differs by the last line and runs without shinyglass.
#'
#' @param name An exact starter name from the catalog or `NULL` for the list.
#' @param plain Use [shiny::shinyApp()] instead of [glass_app()].
#' @param file An optional new R file, such as `"app.R"`. The parent folder
#'   must exist. An existing file is never replaced.
#' @return A data frame of examples, a Shiny app object or, when saving the
#'   source, the file path invisibly.
#' @details The examples use illustrative data. The app runs locally in
#'   the current R process and needs bslib 0.6.2 or later. When running
#'   inside a function, pass the result to [shiny::runApp()].
#' @examples
#' glass_demo()
#' if (interactive()) {
#'   shiny::runApp(glass_demo("weather"))
#' }
#' sample_app <- tempfile(fileext = ".R")
#' glass_demo("health", file = sample_app)
#' unlink(sample_app)
#' @seealso [glass_app()], [glass_migrate()]
#' @export
glass_demo <- function(name = NULL, plain = FALSE, file = NULL) {
  root <- system.file("starters", package = "shinyglass", mustWork = TRUE)
  catalog <- utils::read.csv(file.path(root, "catalog.csv"), stringsAsFactors = FALSE)
  if (is.null(name) && is.null(file)) return(catalog)
  if (!is.character(name) || length(name) != 1L || !name %in% catalog$name) {
    stop("Choose a starter name from glass_demo().", call. = FALSE)
  }
  if (!is.logical(plain) || length(plain) != 1L || is.na(plain)) {
    stop("plain must be TRUE or FALSE.", call. = FALSE)
  }
  path <- file.path(root, paste0(name, ".R"))
  lines <- readLines(path, encoding = "UTF-8")
  if (plain) {
    stopifnot(identical(lines[length(lines)], "shinyglass::glass_app(ui, server)"))
    lines[length(lines)] <- "shinyApp(ui, server)"
  }
  if (!is.null(file)) {
    if (!is.character(file) || length(file) != 1L || is.na(file) ||
        !grepl("[.][rR]$", file) || file.exists(file) || !dir.exists(dirname(file))) {
      stop("Choose a new .R file in an existing directory.", call. = FALSE)
    }
    con <- base::file(file, open = "wxb")
    on.exit(close(con), add = TRUE)
    writeLines(enc2utf8(lines), con, useBytes = TRUE, sep = "\n")
    return(invisible(file))
  }
  if (utils::packageVersion("bslib") < "0.6.2") {
    stop("Update bslib to 0.6.2 or later to run a starter.", call. = FALSE)
  }
  if (plain) {
    # Isolate the copy so Shiny never loads another app's global.R or www.
    tmp <- tempfile("shinyglass-")
    if (!dir.create(tmp, mode = "0700")) stop("Cannot create a starter folder.")
    path <- file.path(tmp, "app.R")
    writeLines(enc2utf8(lines), path, useBytes = TRUE)
  }
  shiny::shinyAppFile(path)
}
