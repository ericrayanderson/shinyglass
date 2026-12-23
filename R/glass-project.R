#' Create an editable project or add home screen assets
#'
#' Use `glass_project()` in a new folder for a runnable app. The RStudio
#' New Project wizard can create the same files. To style an existing app
#' simply change the last line to [glass_app()]. No template is required.
#'
#' For home screen installation in an existing app, run
#' `glass_install_files("www", "My app")` once from the app directory
#' and include `glass_mobile(installable = TRUE)` on the page. Serve the app
#' over HTTPS with a trailing slash. Replace the generated icons with your
#' own PNG files of the same sizes if desired. A running Shiny server
#' and a connection are still needed. The service worker provides a
#' reconnect page and never stores application responses.
#'
#' @param path Project folder or, for `glass_install_files()`, the folder
#'   served at the app root. Existing files are never overwritten.
#' @param template A forecast app, an installable hike planner, a dashboard
#'   or a desktop field guide.
#' @param name Name shown by the device when installing the app.
#' @param short_name Abbreviated name for the home screen.
#' @return The project directory or paths of the generated assets, invisibly.
#' @examples
#' project <- tempfile("hikes-")
#' glass_project(project, "mobile")
#' list.files(project)
#' unlink(project, recursive = TRUE)
#' @export
glass_project <- function(path, template = c("starter", "mobile", "dashboard", "desktop")) {
  template <- match.arg(template)
  .sg_project_folder(path)
  dest <- file.path(path, "app.R")
  if (file.exists(dest)) stop("The project already contains app.R.")
  if (template == "starter") {
    glass_demo("weather", file = dest)
  } else {
    source <- system.file("projects", paste0(template, ".R"), package = "shinyglass", mustWork = TRUE)
    if (template %in% c("mobile", "desktop")) {
      assets <- list.files(file.path(dirname(source), template), full.names = TRUE)
      if (template == "desktop") {
        assets <- c(assets, file.path(dirname(source), "mobile", "coast.svg"))
      }
      www <- file.path(path, "www")
      targets <- file.path(www, basename(assets))
      if (any(file.exists(targets))) stop("The project already contains template assets.")
      if (template == "mobile") glass_install_files(www, "Day hikes") else .sg_project_folder(www)
      for (i in seq_along(assets)) .sg_copy_new(assets[i], targets[i])
    }
    .sg_copy_new(source, dest)
  }
  invisible(path)
}

.sg_project_folder <- function(path) {
  if (!is.character(path) || length(path) != 1L || is.na(path) || !nzchar(trimws(path))) {
    stop("Choose a project folder.")
  }
  if (!dir.exists(path) && !dir.create(path, recursive = TRUE, showWarnings = FALSE)) {
    stop("Cannot create project folder.")
  }
}

.sg_copy_new <- function(source, dest) {
  bytes <- readBin(source, "raw", file.size(source))
  handle <- file(dest, open = "wxb")
  on.exit(close(handle), add = TRUE)
  writeBin(bytes, handle)
}

#' @rdname glass_project
#' @export
glass_install_files <- function(path = "www", name = "Shiny app", short_name = name) {
  for (x in list(name, short_name)) {
    if (!is.character(x) || length(x) != 1L || is.na(x) || !nzchar(trimws(x))) {
      stop("Use a non-empty app name.")
    }
  }
  .sg_project_folder(path)
  root <- system.file("project-assets", package = "shinyglass", mustWork = TRUE)
  sources <- list.files(root, full.names = TRUE)
  files <- file.path(path, basename(sources))
  if (any(file.exists(files))) stop("An install file already exists. No files were written.")
  for (i in seq_along(sources)) {
    if (basename(files[i]) == "sg-manifest.webmanifest") {
      meta <- jsonlite::read_json(sources[i])
      meta$name <- name
      meta$short_name <- short_name
      text <- jsonlite::toJSON(meta, auto_unbox = TRUE, pretty = TRUE)
      handle <- file(files[i], open = "wxb")
      tryCatch(writeLines(enc2utf8(text), handle, useBytes = TRUE), finally = close(handle))
    } else {
      .sg_copy_new(sources[i], files[i])
    }
  }
  invisible(files)
}
