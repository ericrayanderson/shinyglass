#' Reuse appearance settings across Shiny apps
#'
#' Pass a profile to the `config` argument of [glass_app()] or [glass()].
#' A profile is an ordinary named list. Explicit app settings take priority.
#' The built-in profiles respect the device's color scheme unless they
#' specify a preset. They share a catalog and JSON format with Python.
#'
#' Profile files contain validated appearance choices, flags, an optional
#' six-digit hex accent, and intensity from 0 to 1. Keep server options,
#' URLs, arbitrary CSS and persistence settings in application code.
#' For custom CSS properties see [glass_export_tokens()].
#'
#' @param name A name from `names(glass_profiles())`.
#' @param ... Named settings to override the profile.
#' @param profile A named list of appearance settings.
#' @param file Optional local JSON file to read or write.
#' @param text Profile JSON to read instead of a file (up to 16,384 bytes).
#' @return `glass_profiles()` returns descriptions indexed by name.
#'   `glass_profile()` and `glass_import_profile()` return named lists.
#'   `glass_export_profile()` returns a JSON string.
#' @examples
#' glass_profiles()
#' look <- glass_profile("studio", primary = "#006747")
#' ui <- glass(shiny::fluidPage("Sales"), config = look)
#' glass_import_profile(glass_export_profile(look))
#' @export
glass_profiles <- function() {
  vapply(.sg_profile_catalog()$profiles, `[[`, character(1), "label")
}

#' @rdname glass_profiles
#' @export
glass_profile <- function(name = "system", ...) {
  catalog <- .sg_profile_catalog()
  if (!is.character(name) || length(name) != 1L || !name %in% names(catalog$profiles)) {
    stop("Use a name from glass_profiles().")
  }
  .sg_profile_settings(.glass_merge(catalog$profiles[[name]]$settings, list(...)), catalog)
}

.sg_profile_catalog <- function() {
  jsonlite::read_json(system.file("profiles.json", package = "shinyglass", mustWork = TRUE))
}

.sg_profile_settings <- function(settings, catalog = .sg_profile_catalog()) {
  if (!is.list(settings) || !length(settings) || is.null(names(settings)) ||
      anyNA(names(settings)) || anyDuplicated(names(settings))) {
    stop("Expected a non-empty object of unique profile settings.")
  }
  for (key in names(settings)) {
    x <- settings[[key]]
    ok <- length(x) == 1L && !is.object(x) && is.null(dim(x)) &&
      is.atomic(x) && !is.na(x) && if (key %in% names(catalog$choices)) {
        is.character(x) && x %in% unlist(catalog$choices[[key]])
      } else if (key %in% unlist(catalog$flags)) {
        is.logical(x)
      } else if (key == "primary") {
        is.character(x) && grepl("^#[0-9a-fA-F]{6}$", x) && nchar(x) == 7L
      } else if (key == "intensity") {
        is.numeric(x) && is.finite(x) && x >= 0 && x <= 1
      } else FALSE
    if (!ok) stop("Unknown or invalid profile setting: ", key, call. = FALSE)
    settings[[key]] <- if (key == "intensity") as.numeric(x) else unname(x)
  }
  settings
}

#' @rdname glass_profiles
#' @export
glass_export_profile <- function(profile = glass_profile(), file = NULL) {
  catalog <- .sg_profile_catalog()
  data <- list(version = catalog$version, settings = .sg_profile_settings(profile, catalog))
  text <- as.character(jsonlite::toJSON(data, auto_unbox = TRUE, digits = NA, pretty = TRUE))
  if (!is.null(file)) writeLines(text, file, useBytes = TRUE)
  text
}

#' @rdname glass_profiles
#' @export
glass_import_profile <- function(text = NULL, file = NULL) {
  if (is.null(text) == is.null(file)) stop("Supply either text or a file.")
  if (!is.null(file)) {
    if (!is.character(file) || length(file) != 1L || !file.exists(file) ||
        dir.exists(file) || file.size(file) > 16384L) stop("Expected a local profile up to 16,384 bytes.")
    text <- paste(readLines(file, warn = FALSE, encoding = "UTF-8"), collapse = "\n")
  }
  if (!is.character(text) || length(text) != 1L || is.na(text) ||
      nchar(text, type = "bytes") > 16384L || !startsWith(trimws(text), "{")) {
    stop("Expected a JSON profile up to 16,384 bytes.")
  }
  data <- jsonlite::parse_json(text, simplifyVector = FALSE)
  catalog <- .sg_profile_catalog()
  if (!identical(sort(names(data)), c("settings", "version")) ||
      !identical(data$version, catalog$version)) stop("Unsupported profile format or version.")
  .sg_profile_settings(data$settings, catalog)
}
