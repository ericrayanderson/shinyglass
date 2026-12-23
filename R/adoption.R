#' Apply glass to an existing Shiny page or bslib theme
#'
#' Wrap a complete page once, after its layout is constructed. Input IDs,
#' output bindings and server code stay in place. `glass()` also accepts a
#' Bootstrap 5 theme (including custom rules and fonts), or a UI factory.
#' Existing glass objects are returned unchanged. For a fresh configuration,
#' start from the original page. Use `glass_inspect()` before migration.
#' To adopt an existing application in place, change the function name
#' `shinyApp` to [glass_app()] and keep its original arguments.
#'
#' @param x A page, UI function or bslib theme.
#' @param ... Named arguments to [glass_theme()]. Explicit settings take
#'   precedence over application defaults and the original primary color.
#' @param config Named defaults. Set `options(shinyglass.defaults = list(...))`
#'   at application startup or supply a list inside a per-session UI function.
#' @param strategy `auto` preserves explicit older Bootstrap themes and
#'   AdminLTE pages via a CSS overlay. A custom UI built from tags or a
#'   template also uses this overlay if there is no Shiny Bootstrap dependency.
#'   `theme` installs a Bootstrap 5 theme.
#'   `overlay` keeps the host framework and its layout in place.
#'   `static` adds an external stylesheet only, with no shinyglass script,
#'   inline style or Sass compilation. This path accepts a page and `preset`
#'   ("auto", "light" or "dark"). The host app still has its own dependencies.
#' @return The decorated object. `glass_inspect()` returns a migration report.
#' @examples
#' ui <- shiny::fluidPage(shiny::textInput("name", "Name"))
#' glass_inspect(ui)
#' themed <- glass(ui)
#' brand <- glass(bslib::bs_theme(version = 5, primary = "#006747"))
#' @export
glass <- function(x, ..., config = getOption("shinyglass.defaults", list()),
                  strategy = c("auto", "theme", "overlay", "static")) {
  if (isTRUE(attr(x, "shinyglass"))) return(x)
  strategy <- match.arg(strategy)
  args <- .glass_merge(config, list(...))
  if (is.function(x)) {
    force(x); force(args); force(strategy)
    apply_page <- function(page) {
      # Routing, redirects and custom HTTP responses are also valid Shiny UI.
      if (is.null(page) || inherits(page, "httpResponse")) return(page)
      glass(page, config = args, strategy = strategy)
    }
    wrapped <- if (length(formals(x))) {
      function(...) apply_page(x(...))
    } else {
      function() apply_page(x())
    }
    attr(wrapped, "http_methods_supported") <- attr(x, "http_methods_supported", exact = TRUE)
    attr(wrapped, "shinyglass") <- TRUE
    return(wrapped)
  }
  if (strategy == "static") return(.glass_static(x, args))
  info <- glass_inspect(x)
  if (info$decorated) return(x)
  if (strategy == "auto") strategy <- info$strategy
  if (strategy == "unsupported") {
    stop("Expected a Shiny page, a UI function or a bslib theme.",
         call. = FALSE)
  }
  if (is.null(args$design)) args$design <- "adaptive"
  if (is.null(args$preset)) args$preset <- "auto"
  if (bslib::is_bs_theme(x)) {
    if (info$bootstrap != "5" || strategy == "overlay") {
      stop("Wrap the complete page for a legacy overlay. Theme composition needs Bootstrap 5.",
           call. = FALSE)
    }
    return(do.call(glass_theme, c(args, list(.base = x))))
  }
  if (!inherits(x, c("shiny.tag", "shiny.tag.list"))) stop("Expected an HTML page.")
  if (strategy == "overlay") {
    x <- htmltools::attachDependencies(x, .glass_overlay(args, info$bootstrap), append = TRUE)
  } else {
    loc <- .glass_bootstrap(x)
    if (is.null(loc)) stop("No replaceable Bootstrap dependency. Use strategy = 'overlay'.")
    if (!is.null(loc$theme) && info$bootstrap != "5") {
      stop("Explicit legacy Bootstrap theme. Use strategy = 'overlay'.")
    }
    # page_*() passes a complete Bootstrap theme even when the app has
    # supplied no branding. Align that case with an ordinary fluidPage().
    base <- loc$theme
    # bslib 0.6 distinguishes the string "5" (its page default) from the
    # number 5 inside the Sass bundle. Match only an untouched default.
    if (identical(args$design, "adaptive") && !is.null(base) &&
        (identical(base, bslib::bs_theme(version = "5")) ||
         identical(base, bslib::bs_theme(version = 5)))) base <- NULL
    theme <- do.call(glass_theme, c(args, list(.base = base)))
    if (length(loc$path)) {
      # A page wrapped in tagList() still owns its Bootstrap dependency.
      page <- x[[loc$path]]
      x[[loc$path]] <- .glass_set_bootstrap(page, loc, theme)
    } else {
      x <- .glass_set_bootstrap(x, loc, theme)
    }
  }
  attr(x, "shinyglass") <- TRUE
  x
}

.glass_set_bootstrap <- function(x, loc, theme) {
  if (loc$attached) {
    # Shiny resolves a themed bootstrapLib before sibling components.
    deps <- htmltools::htmlDependencies(x)
    htmltools::htmlDependencies(x) <- deps[-loc$i]
    lang <- attr(x, "lang", exact = TRUE)
    x <- htmltools::tagList(shiny::bootstrapLib(theme), x)
    attr(x, "lang") <- lang
  } else {
    x[[loc$i]] <- shiny::bootstrapLib(theme)
  }
  if (inherits(x, "bslib_page")) attr(x, "bs_theme") <- theme
  x
}

.glass_merge <- function(defaults, overrides) {
  for (args in list(defaults, overrides)) {
    if (!is.list(args) || (length(args) &&
        (is.null(names(args)) || any(!nzchar(names(args))) ||
         anyDuplicated(names(args)) || ".base" %in% names(args)))) {
      stop("Use a list of uniquely named theme arguments.", call. = FALSE)
    }
  }
  defaults[names(overrides)] <- overrides
  defaults
}

# Do not evaluate arbitrary tag functions. Only replace the factory from
# the installed Shiny version, leaving the captured original theme untouched.
.glass_bootstrap <- function(x, path = integer(), ref = shiny::bootstrapLib()) {
  for (attached in c(FALSE, TRUE)) {
    items <- if (attached) htmltools::htmlDependencies(x) else unclass(x)
    for (i in seq_along(items)) {
      f <- items[[i]]
      if (inherits(f, "shiny.tag.function") && is.function(f) &&
          identical(body(f), body(ref)) &&
          identical(parent.env(environment(f)), parent.env(environment(ref))) &&
          exists("theme", environment(f), inherits = FALSE)) {
        # Shiny emits a character theme as a sibling head/link, then
        # attaches an unthemed bootstrapLib() to the page.
        custom <- attached && any(vapply(unclass(x), function(node) {
          if (!inherits(node, "shiny.tag") || !identical(node$name, "head")) return(FALSE)
          any(vapply(node$children, function(link) {
            inherits(link, "shiny.tag") && identical(link$name, "link") &&
              identical(link$attribs$rel, "stylesheet")
          }, logical(1)))
        }, logical(1)))
        return(list(i = i, attached = attached, theme = environment(f)$theme,
                    custom = custom, path = path))
      }
    }
  }
  if (inherits(x, "shiny.tag.list")) {
    for (i in seq_along(x)) {
      if (inherits(x[[i]], "shiny.tag.list")) {
        found <- .glass_bootstrap(x[[i]], c(path, i), ref)
        if (!is.null(found)) return(found)
      }
    }
  }
  NULL
}

# A dashboard can wrap its body in more than one list, alongside dependency
# objects. Stop at tag boundaries and never invoke a user-supplied UI factory.
.glass_shell <- function(x) {
  if (inherits(x, "shiny.tag")) {
    if (x$name %in% c("body", "html")) return(x)
    return(NULL)
  }
  if (inherits(x, "shiny.tag.list")) {
    for (item in x) {
      el <- .glass_shell(item)
      if (!is.null(el)) return(el)
    }
  }
  NULL
}

# bslib::bs_theme_update() rebuilds a bundle and drops custom attributes.
# Read the public Sass layer metadata without compiling CSS or evaluating UI.
.glass_has_runtime <- function(theme) {
  if (!bslib::is_bs_theme(theme)) return(FALSE)
  if (isTRUE(attr(theme, "shinyglass"))) return(TRUE)
  deps <- sass::as_sass_layer(theme)$html_deps
  any(vapply(deps, function(d) identical(d$name, "shinyglass"), logical(1)))
}

#' @rdname glass
#' @export
glass_inspect <- function(x) {
  theme <- NULL
  version <- NA_character_
  strategy <- "unsupported"
  if (bslib::is_bs_theme(x)) {
    theme <- x
    strategy <- "theme"
  } else if (is.function(x)) {
    strategy <- "deferred"
  } else if (inherits(x, c("shiny.tag.list", "shiny.tag"))) {
    # A tag, tag list, or htmlTemplate() can be the whole UI. Without a
    # replaceable Bootstrap dependency leave the host framework alone.
    strategy <- "overlay"
    loc <- .glass_bootstrap(x)
    if (!is.null(loc)) {
      theme <- loc$theme
      version <- "3"
      strategy <- if (loc$custom || is.character(theme)) "overlay" else "theme"
    }
    shell <- .glass_shell(x)
    if (!is.null(shell) && is.null(loc)) {
      classes <- paste(shell$attribs$class, collapse = " ")
      if (grepl("(^| )skin-", classes)) version <- "3"
      else if (grepl("(^| )sidebar-mini( |$)", classes)) version <- "4"
    }
  }
  if (bslib::is_bs_theme(theme)) {
    version <- as.character(bslib::theme_version(theme))
    if (version != "5") strategy <- "overlay"
  }
  decorated <- isTRUE(attr(x, "shinyglass")) || .glass_has_runtime(theme)
  list(bootstrap = version, strategy = strategy, decorated = decorated,
       advice = if (decorated) "Glass is already active." else switch(strategy,
         theme = "Apply glass() once. Check any Bootstrap 3-specific CSS.",
         overlay = "Keep the existing layout and styles. Check color and contrast.",
         deferred = "Inspect the page returned by the UI function.",
         "Supply a complete Shiny UI or a bslib theme."))
}

.glass_static <- function(x, args) {
  if (!inherits(x, c("shiny.tag", "shiny.tag.list"))) {
    stop("Use strategy = 'static' on a complete page.", call. = FALSE)
  }
  if (length(setdiff(names(args), c("preset", "design"))) ||
      (!is.null(args$design) && !identical(args$design, "adaptive"))) {
    stop("Static delivery supports only preset and the adaptive design.", call. = FALSE)
  }
  preset <- match.arg(args$preset, c("auto", "light", "dark"))
  files <- c("glass.css", if (preset != "auto") paste0(preset, ".css"))
  styles <- htmltools::htmlDependency(
    name = "shinyglass-static", version = as.character(utils::packageVersion("shinyglass")),
    src = system.file("portable", package = "shinyglass", mustWork = TRUE),
    stylesheet = files, all_files = FALSE
  )
  x <- htmltools::attachDependencies(x, styles, append = TRUE)
  attr(x, "shinyglass") <- TRUE
  x
}

.glass_overlay <- function(args, bootstrap = NA_character_) {
  # Keep the host Bootstrap and load only the appearance dependencies.
  theme <- do.call(glass_theme, args)
  # Keep deferred dependencies, but never compile the replacement Bootstrap.
  deps <- sass::as_sass_layer(theme)$html_deps
  deps <- Filter(function(d) startsWith(d$name, "shinyglass"), deps)
  deps[[length(deps) + 1L]] <- htmltools::htmlDependency(
    name = "shinyglass-overlay", version = as.character(utils::packageVersion("shinyglass")),
    src = system.file("css-overlay", package = "shinyglass"),
    stylesheet = "overlay.css",
    head = sprintf("<script>document.documentElement.dataset.sgBootstrap='%s';</script>",
                   if (bootstrap %in% c("3", "4")) bootstrap else "host"), all_files = FALSE)
  deps
}
