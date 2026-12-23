# Match only an unqualified constructor or an explicit package namespace.
# Keep the original script and its parse positions for the proposed edit.
.sg_call_name <- function(expr, namespaces = "shiny") {
  if (!is.call(expr)) return("")
  head <- expr[[1L]]
  if (is.name(head)) return(as.character(head))
  if (is.call(head) && length(head) == 3L && identical(head[[1L]], quote(`::`)) &&
      is.name(head[[2L]]) && as.character(head[[2L]]) %in% namespaces &&
      is.name(head[[3L]])) return(as.character(head[[3L]]))
  ""
}

.sg_script_expr <- function(source) {
  lines <- sub("\r$", "", source$lines)
  parse(text = lines, keep.source = FALSE, encoding = "UTF-8",
        srcfile = srcfilecopy(source$path, lines, isFile = TRUE))
}

# Older split apps register the final page or server with Shiny. In the
# preview, take the return value directly instead of registering a global.
.sg_split_return <- function(source, registration) {
  t <- source$tokens
  if (is.null(t) || !nrow(t)) return(NULL)
  t <- t[t$token != "COMMENT", ]
  code <- .sg_script_expr(source)
  n <- length(code)
  if (!n) return(NULL)
  nodes <- t[t$parent == 0L & t$token %in% c("expr", "expr_or_assign_or_help"), ]
  if (nrow(nodes) != n) return(NULL)
  pos <- nodes[n, ]
  expr <- code[[n]]
  assignment <- .sg_call_name(expr) %in% c("<-", "=")
  if (assignment) {
    if (!is.name(expr[[2L]])) return(NULL)
    expr <- expr[[3L]]
    parts <- t[t$parent == pos$id, ]
    if (nrow(parts) != 3L || !parts$token[2L] %in% c("LEFT_ASSIGN", "EQ_ASSIGN")) return(NULL)
    pos <- parts[3L, ]
  }
  registrations <- sum(t$token == "SYMBOL_FUNCTION_CALL" & t$text == registration)
  if (registrations) {
    if (registrations != 1L || .sg_call_name(expr) != registration ||
        length(expr) != 2L || identical(expr[[2L]], quote(expr = )) || is.null(expr[[2L]])) return(NULL)
    if (is.name(expr[[1L]]) && any(t$token %in% c("SYMBOL", "SYMBOL_FORMALS") &
                                    t$text == registration)) return(NULL)
    arg <- if (registration == "shinyUI") "ui" else "func"
    if (!is.null(names(expr)) && !names(expr)[2L] %in% c("", arg)) return(NULL)
    parts <- t[t$parent == pos$id & t$token == "expr", ]
    if (nrow(parts) != 2L) return(NULL)
    pos <- parts[2L, ]
    expr <- expr[[2L]]
    if (assignment) code[[n]][[3L]] <- expr else code[[n]] <- expr
  }
  list(expr = expr, pos = pos, parsed = code)
}

.sg_ui_migration <- function(source) {
  t <- source$tokens
  if (is.null(t) || any(t$token == "SYMBOL_FUNCTION_CALL" &
                        t$text %in% c("glass", "glass_app", "glass_theme", "shinyApp"))) return(NULL)
  value <- .sg_split_return(source, "shinyUI")
  if (is.null(value)) return(NULL)
  expr <- value$expr
  tags <- c("tagList", "htmlTemplate", "div")
  pages <- c(tags, "uiOutput", "htmlOutput",
             "fluidPage", "fixedPage", "fillPage", "basicPage", "navbarPage", "bootstrapPage",
             "page", "page_fluid", "page_fixed", "page_fillable", "page_navbar", "page_sidebar",
             "dashboardPage", "dashboardPagePlus", "bs4DashPage", "function")
  namespaces <- c("shiny", "bslib", "shinydashboard", "shinydashboardPlus", "bs4Dash")
  name <- .sg_call_name(expr, namespaces)
  if (name == "" && .sg_call_name(expr, "htmltools") %in% tags) {
    name <- .sg_call_name(expr, "htmltools")
  }
  if (!identical(expr, quote(ui)) && !name %in% pages) return(NULL)
  if (nzchar(name) && is.name(expr[[1L]]) && name != "function" &&
      any(t$token %in% c("SYMBOL", "SYMBOL_FORMALS") & t$text == name)) return(NULL)

  pos <- value$pos
  first <- pos$line1
  last <- pos$line2
  changed <- unique(c(first, last))
  before <- source$lines[changed]
  # Work from the end so a one-line page uses its original columns too.
  insert <- function(line, offset, text) {
    paste0(substr(line, 1L, offset), text, substring(line, offset + 1L))
  }
  source$lines[last] <- insert(source$lines[last], pos$col2, ")")
  source$lines[first] <- insert(source$lines[first], pos$col1 - 1L, "shinyglass::glass(")
  source$tokens <- .sg_script_tokens(source$lines)
  edited <- .sg_split_return(source, "shinyUI")
  expected <- as.call(list(quote(shinyglass::glass), expr))
  if (is.null(edited) || !identical(utils::removeSource(edited$expr), utils::removeSource(expected))) {
    stop("Could not isolate the page safely. Wrap the completed UI in shinyglass::glass().",
         call. = FALSE)
  }
  change <- data.frame(line = changed, before = sub("\r$", "", before),
                       after = sub("\r$", "", source$lines[changed]), stringsAsFactors = FALSE)
  list(source = source, parsed = edited$parsed, change = change, split = TRUE)
}

.sg_split_app <- function(parsed, folder) {
  files <- .sg_app_sources(folder)
  find <- function(name) files[tolower(basename(files)) == name]
  servers <- find("server.r")
  globals <- find("global.r")
  if (length(servers) != 1L || length(globals) > 1L) {
    stop("A split preview needs ui.R, one server.R and at most one global.R.", call. = FALSE)
  }
  server <- .sg_split_return(.sg_read_script(servers), "shinyServer")
  if (is.null(server)) {
    stop("End server.R with a server function or a single shinyServer() call.", call. = FALSE)
  }
  # Keep global.R and R/ bindings visible to both scripts without adding
  # them to the preview user's global workspace.
  globals_env <- new.env(parent = globalenv())
  shared <- new.env(parent = globals_env)
  if (isTRUE(getOption("shiny.autoload.r", TRUE))) {
    shiny::loadSupport(folder, renv = shared, globalrenv = globals_env)
  } else if (length(globals)) {
    eval(.sg_script_expr(.sg_read_script(globals)), envir = globals_env)
  }
  ui <- eval(parsed, envir = new.env(parent = shared))
  func <- eval(server$parsed, envir = new.env(parent = shared))
  shiny::shinyApp(ui, func)
}
