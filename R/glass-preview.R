#' Try glass on an existing app without editing it
#'
#' Run this in the folder that contains your `app.R` or your `ui.R` and
#' `server.R` files. The preview applies the same edit
#' as [glass_migrate()] in memory and runs the result using [shiny::runApp()].
#' Stop the app as usual to return to the console. Restart the preview
#' to pick up edits. For a permanent change, use [glass_app()] in `app.R`
#' or [glass()] at the end of `ui.R`.
#'
#' **Only run apps you trust.** This executes the app and its support
#' files, with their usual access to data and services. Previewing does
#' not write a copy or modify the source. The app can still write files
#' or make other changes of its own. Use [glass_migrate()] to inspect the
#' edit without running code.
#'
#' A single file must return one direct `shinyApp(...)` or
#' `shiny::shinyApp(...)` call, optionally assigned to a name. Split
#' apps must return a recognized page, tag tree, template or UI function
#' in `ui.R` and a function in `server.R`.
#' The preview shares `global.R` and `R/` helpers between the two scripts,
#' using a local environment for `global.R`. It also serves `www/` assets.
#' This preview is for local development.
#'
#' @param path An app directory or a UTF-8 R file. Defaults to
#'   the current directory.
#' @param ... Options for [shiny::runApp()], such as `port` and
#'   `launch.browser`. To try a theme setting, use `shinyglass.defaults`
#'   as described in [glass()].
#' @return The value returned by [shiny::runApp()] when the app stops.
#' @examples
#' if (interactive()) {
#'   path <- tempfile(fileext = ".R")
#'   glass_demo("maps", plain = TRUE, file = path)
#'   glass_preview(path)
#'   unlink(path)
#' }
#' @export
glass_preview <- function(path = ".", ...) {
  edit <- .sg_migration(path)
  if (is.null(edit)) {
    stop("No direct shinyApp() call or standard ui.R page to preview. Use shinyglass::glass(ui) at the UI return point.",
         call. = FALSE)
  }
  if (!isTRUE(edit$split) && !.sg_returns_app(edit$parsed)) {
    stop("End the preview file with shinyApp(ui, server) or return its assigned name.",
         call. = FALSE)
  }
  folder <- dirname(normalizePath(edit$source$path, mustWork = TRUE))
  previous <- setwd(folder)
  on.exit(setwd(previous), add = TRUE)
  shiny::runApp(.sg_preview_app(edit$parsed, folder, split = isTRUE(edit$split)), ...)
}

.sg_returns_app <- function(parsed) {
  n <- length(parsed)
  last <- parsed[[n]]
  name <- NULL
  if (is.symbol(last) && n > 1L) {
    name <- last
    last <- parsed[[n - 1L]]
  }
  if (!is.call(last)) return(FALSE)
  if (identical(last[[1L]], quote(`<-`)) || identical(last[[1L]], quote(`=`))) {
    if (!is.symbol(last[[2L]]) || (!is.null(name) && !identical(name, last[[2L]]))) {
      return(FALSE)
    }
    last <- last[[3L]]
  } else if (!is.null(name)) {
    return(FALSE)
  }
  is.call(last) && identical(last[[1L]], quote(shinyglass::glass_app))
}

.sg_preview_app <- function(parsed, folder, split = FALSE) {
  if (split) {
    app <- .sg_split_app(parsed, folder)
  } else {
    # Use the app.R convention. R/ helpers live in a shared parent and
    # global.R is reserved for split apps.
    shared <- globalenv()
    if (isTRUE(getOption("shiny.autoload.r", TRUE))) {
      shared <- new.env(parent = shared)
      shiny::loadSupport(folder, renv = shared, globalrenv = NULL)
    }
    app <- eval(parsed, envir = new.env(parent = shared))
  }
  if (!shiny::is.shiny.appobj(app)) {
    stop("The preview file must return a Shiny app.", call. = FALSE)
  }
  # runApp(object) has no app directory. Supply the same static root
  # as runApp("app.R"), without exposing the app source or other files.
  www <- file.path(folder, "www")
  if (dir.exists(www)) {
    app$staticPaths[["/"]] <- httpuv::staticPath(www, indexhtml = FALSE, fallthrough = TRUE)
  }
  app
}
