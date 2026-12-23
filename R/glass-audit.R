#' Preview an existing app's adoption of glass
#'
#' Change `shinyApp` to [glass_app()] to get started. The optional helpers
#' here can help you check a larger project. Neither runs the app, sources
#' files, compiles a theme, or evaluates a supplied UI function.
#'
#' `glass_audit()` accepts the same objects as [glass_inspect()] or a path.
#' For source files the report uses a syntax tree. It flags common migration
#' risks such as fixed overlays, custom CSS, unlabeled inputs and repeated
#' literal IDs. Conditional branches and module namespaces can account for
#' legitimate repetitions. Review the report in the context of the running app.
#'
#' `glass_migrate()` previews a single top-level `shinyApp(...)` or
#' `shiny::shinyApp(...)` call, optionally assigned to a name. It only
#' changes the function name. In a split app, it wraps the page returned
#' by `ui.R` in [glass()]. It recognizes standard Shiny, bslib and dashboard
#' constructors, UI functions and a final `ui` name, including an outer
#' `shinyUI()`. Custom launchers and already decorated pages need no
#' automated edit. Use [glass_preview()] to run a trusted app with the
#' proposed change in memory.
#'
#' @param x A Shiny page, UI function, bslib theme, UTF-8 R file, or app
#'   directory containing `app.R`, `ui.R`, `server.R` or `global.R`. Defaults
#'   to the current directory.
#' @param path A UTF-8 R script, or a directory containing `app.R` or
#'   `ui.R`. Defaults to the current directory.
#' @param output Optional path to a new R file. An existing file is never
#'   overwritten. The default only previews the proposed change.
#' @return A data frame with review notes or proposed source lines.
#' @examples
#' ui <- shiny::fluidPage(shiny::textInput("name", "Name"))
#' glass_audit(ui)
#' path <- tempfile(fileext = ".R")
#' writeLines("shiny::shinyApp(ui, server)", path)
#' glass_migrate(path)
#' unlink(path)
#' @export
glass_audit <- function(x = ".") {
  if (!is.character(x)) {
    report <- glass_inspect(x)
    advice <- .sg_note("UI", NA_integer_, report$strategy, report$advice,
                       if (report$strategy == "unsupported") "review" else "info")
    return(rbind(advice, .sg_ui_notes(x)))
  }
  .sg_source_path(x)
  files <- x
  if (dir.exists(x)) {
    files <- .sg_app_sources(x)
    if (!length(files)) stop("No Shiny app source files found.", call. = FALSE)
  }
  out <- do.call(rbind, lapply(files, .sg_source_notes))
  rownames(out) <- NULL
  out
}

.sg_note <- function(source, line, check, detail, severity = "review") {
  data.frame(source = basename(source), line = as.integer(line), severity = severity,
             check = check, detail = detail, stringsAsFactors = FALSE)
}

.sg_ui_notes <- function(page) {
  ids <- character()
  walk <- function(tag) {
    if (inherits(tag, "shiny.tag")) {
      id <- tag$attribs$id
      if (is.character(id) && length(id) == 1L && nzchar(id)) ids <<- c(ids, id)
      for (child in tag$children) walk(child)
    } else if (inherits(tag, "shiny.tag.list") || (is.list(tag) && !is.object(tag))) {
      for (child in tag) walk(child)
    }
  }
  walk(page)
  duplicates <- unique(ids[duplicated(ids)])
  if (!length(duplicates)) return(NULL)
  .sg_note("UI", NA_integer_, "duplicate-id", paste("Repeated HTML ID", duplicates))
}

.sg_source_path <- function(x) {
  if (!is.character(x) || length(x) != 1L || is.na(x) || !nzchar(x) || !file.exists(x)) {
    stop("Supply an existing local R file or app directory.", call. = FALSE)
  }
}

.sg_app_sources <- function(folder) {
  paths <- list.files(folder, "^(app|ui|server|global)[.]r$", full.names = TRUE, ignore.case = TRUE)
  paths[!dir.exists(paths)]
}

.sg_read_script <- function(path) {
  .sg_source_path(path)
  if (dir.exists(path)) {
    files <- .sg_app_sources(path)
    names <- tolower(basename(files))
    app <- files[names == "app.r"]
    ui <- files[names == "ui.r"]
    if (length(app) && length(ui) && "server.r" %in% names) {
      stop("Both app.R and a split app are present. Supply app.R or ui.R directly.", call. = FALSE)
    }
    path <- if (length(app)) app else ui
    if (!length(path)) stop("Choose a folder containing app.R or ui.R.", call. = FALSE)
    if (length(path) > 1L) stop("Multiple matching files. Supply the intended script.", call. = FALSE)
  }
  if (!grepl("[.][rR]$", path) || !utils::file_test("-f", path)) {
    stop("Supply an R source file.", call. = FALSE)
  }
  bytes <- readBin(path, "raw", n = file.size(path))
  text <- rawToChar(bytes)
  if (!validUTF8(text)) stop("Save the R script as UTF-8 first.", call. = FALSE)
  Encoding(text) <- "UTF-8"
  bom <- startsWith(text, "\ufeff")
  if (bom) text <- substring(text, 2L)
  # Keep the original line endings and any final newline in the copy. Tabs
  # expand in parse data, so use a same-length space for locating tokens.
  lines <- strsplit(paste0(text, "\n"), "\n", fixed = TRUE)[[1L]]
  list(tokens = .sg_script_tokens(lines), lines = lines, bom = bom, path = path)
}

.sg_script_tokens <- function(lines) {
  utils::getParseData(parse(text = chartr("\t", " ", sub("\r$", "", lines)),
                            keep.source = TRUE, encoding = "UTF-8"))
}

.sg_launchers <- function(tokens) {
  out <- list()
  calls <- which(tokens$token == "SYMBOL_FUNCTION_CALL" & tokens$text == "shinyApp")
  masked <- any(tokens$token %in% c("SYMBOL", "SYMBOL_FORMALS") & tokens$text == "shinyApp")
  for (i in calls) {
    head <- tokens[tokens$id == tokens$parent[i], ]
    if (!nrow(head) || head$line1 != head$line2) next
    parts <- tokens[tokens$parent == head$id, ]
    simple <- nrow(parts) == 1L && !masked
    qualified <- identical(parts$text, c("shiny", "::", "shinyApp"))
    if (!simple && !qualified) next
    # Accept only a direct expression or a top-level assignment. In
    # particular, never change quoted code, other packages or method calls.
    call <- tokens[tokens$id == head$parent, ]
    if (!nrow(call)) next
    if (call$parent != 0L) {
      parent <- tokens[tokens$id == call$parent, ]
      expr <- tokens[tokens$parent == call$parent, ]
      if (parent$parent != 0L || nrow(expr) != 3L ||
          !expr$token[2L] %in% c("LEFT_ASSIGN", "EQ_ASSIGN") ||
          expr$id[3L] != call$id) next
    }
    out[[length(out) + 1L]] <- head
  }
  out
}

.sg_source_notes <- function(path) {
  t <- .sg_read_script(path)$tokens
  if (is.null(t)) return(.sg_note(path, NA_integer_, "source", "Empty script.", "info"))
  t <- t[t$token != "COMMENT", ]
  fn <- t$text[t$token == "SYMBOL_FUNCTION_CALL"]
  state <- new.env(parent = emptyenv())
  state$notes <- list()
  add <- function(line, name, detail, severity = "review") {
    state$notes[[length(state$notes) + 1L]] <- .sg_note(path, line, name, detail, severity)
  }
  launches <- .sg_launchers(t)
  if ("glass_app" %in% fn || "glass" %in% fn || "glass_theme" %in% fn) {
    add(NA_integer_, "installed", "Glass calls found. Check the active page before adding another.", "info")
  } else if (length(launches) == 1L) {
    add(launches[[1L]]$line1, "launcher", "Replace shinyApp with shinyglass::glass_app.", "info")
  } else if (!tolower(basename(path)) %in% c("server.r", "global.r")) {
    add(NA_integer_, "page", "Wrap the completed UI in shinyglass::glass(ui) at its return point.", "info")
  }
  rules <- list(
    "dashboardPage" = "Keep AdminLTE with the automatic overlay. Check custom skins and sidebars.",
    "bs_theme" = "Keep the host brand and test both appearance modes.",
    "setCurrentTheme" = "Use glass(theme) when replacing the entire theme at runtime.",
    "shinytheme" = "Use the overlay to retain the older Bootstrap stylesheet.",
    "absolutePanel" = "Check fixed panels at phone width and 400% zoom.",
    "includeCSS" = "Check imported CSS against the selected Bootstrap version.",
    "style" = "Review custom CSS for fixed sizes and Bootstrap-specific rules.",
    "renderUI" = "Test inserted controls and focus after output changes.",
    "renderPlot" = "Check plot backgrounds and labels in both appearances.",
    "moduleServer" = "Use glass once at the page level. Keep module namespaces.",
    "navbarMenu" = "Complex menus keep the original navigation at phone widths."
  )
  for (name in intersect(names(rules), fn)) {
    hit <- which(t$token == "SYMBOL_FUNCTION_CALL" & t$text == name)[1L]
    add(t$line1[hit], name, rules[[name]])
  }
  found <- character()
  if (nrow(t) > 0L) {
    parents <- integer(max(t$id))
    parents[t$id] <- t$parent
    children <- split(seq_len(nrow(t)), t$parent)
    parts <- function(id) t[children[[as.character(id)]], ]
  }
  for (i in which(t$token == "SYMBOL_FUNCTION_CALL" &
                  grepl("(Input|Output|Buttons)$|^action(Button|Link)$", t$text) &
                  !grepl("^update", t$text))) {
    args <- parts(parents[t$parent[i]])
    if (nrow(args) < 4L) next
    arg <- function(names, pos) {
      label <- which(args$token == "SYMBOL_SUB" & args$text %in% names)
      at <- if (length(label)) label[1L] + 2L else c(3L, which(args$text == ",") + 1L)[pos]
      if (is.na(at) || at > nrow(args) || !identical(args$token[at], "expr")) return(NULL)
      leaf <- parts(args$id[at])
      if (nrow(leaf) != 1L || !leaf$token %in% c("STR_CONST", "NULL_CONST")) return(NULL)
      leaf$text
    }
    id <- arg(c("inputId", "outputId"), 1L)
    if (!is.null(id) && id != "NULL") {
      id <- substring(id, 2L, nchar(id) - 1L)
      if (id %in% found) add(t$line1[i], "duplicate-id", paste("Repeated literal ID", id))
      found <- c(found, id)
    }
    if (!endsWith(t$text[i], "Output") &&
        isTRUE(arg("label", 2L) %in% c("NULL", "''", '""'))) {
      add(t$line1[i], "label", "Provide a visible label or an accessible name.")
    }
  }
  notes <- state$notes
  if (!length(notes)) return(.sg_note(path, NA_integer_, "source", "No migration notes.", "info"))
  do.call(rbind, notes)
}

.sg_migration <- function(path) {
  source <- .sg_read_script(path)
  if (tolower(basename(source$path)) == "ui.r") return(.sg_ui_migration(source))
  matches <- .sg_launchers(source$tokens)
  if (!length(matches)) {
    return(NULL)
  }
  if (length(matches) > 1L) stop("Multiple launchers found. Change the intended call directly.", call. = FALSE)
  hit <- matches[[1L]]
  line <- hit$line1
  before <- source$lines[line]
  name <- substr(before, hit$col1, hit$col2)
  if (!grepl("^(shiny[[:blank:]]*::[[:blank:]]*)?shinyApp$", name)) {
    stop("Could not isolate the launcher safely.", call. = FALSE)
  }
  after <- paste0(substr(before, 1L, hit$col1 - 1L), "shinyglass::glass_app",
                  substring(before, hit$col2 + 1L))
  source$lines[line] <- after
  parsed <- .sg_script_expr(source)
  change <- data.frame(line = line, before = sub("\r$", "", before), after = sub("\r$", "", after),
                       stringsAsFactors = FALSE)
  list(source = source, parsed = parsed, change = change)
}

#' @rdname glass_audit
#' @export
glass_migrate <- function(path = ".", output = NULL) {
  edit <- .sg_migration(path)
  if (is.null(edit)) {
    if (!is.null(output)) {
      stop("No direct Shiny launcher or standard ui.R page to migrate. Use glass(ui).", call. = FALSE)
    }
    return(data.frame(line = integer(), before = character(), after = character()))
  }
  if (!is.null(output)) {
    source <- edit$source
    if (!is.character(output) || length(output) != 1L || is.na(output) ||
        !grepl("[.][rR]$", output) || file.exists(output)) {
      stop("Choose a new .R file. No existing file will be overwritten.", call. = FALSE)
    }
    con <- file(output, open = "wxb")
    on.exit(close(con), add = TRUE)
    bytes <- paste0(if (source$bom) "\ufeff" else "", paste(source$lines, collapse = "\n"))
    writeBin(charToRaw(enc2utf8(bytes)), con)
  }
  edit$change
}
