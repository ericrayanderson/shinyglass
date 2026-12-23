#' Arrange dashboard panels and add keyboard shortcuts
#'
#' Add a dashboard with an Edit layout button. Drag the handle or use
#' the earlier and later buttons. A focused handle also accepts arrow keys,
#' Home and End. Use [glass_toolbar()] with `customize = TRUE` for a row
#' of actions that users can hide and rearrange. Both keep each Shiny
#' control and its input ID. Use a regular page with [glass_app()].
#'
#' @param ... Panels, usually [bslib::card()] objects.
#' @param id Unique ID for this layout. Use [shiny::NS()] inside modules.
#' @param label Accessible group name.
#' @param columns Maximum columns on a wide screen, from 1 to 4.
#' @param keys Stable, unique labels, one per item. The names of `...`
#'   are used if present. Use public labels without personal data.
#' @param persist Save layout order and hidden keys in browser storage
#'   under the current site, path and `id`. Requires an ID and stable
#'   labels. Input values are never saved. Use Reset to clear it.
#' @param control A single button, link or input. Buttons and links are
#'   activated. Other form controls receive focus.
#' @param key A modifier and a key, for example `"Mod+Enter"` or
#'   `"Mod+Shift+Enter"`. Mod means Command on a Mac and Control elsewhere.
#'   Use one letter, digit, slash or Enter. Avoid system and browser
#'   shortcuts. Keep the control visible for touch and keyboard access.
#'   Shortcuts pause while typing, composing text or using a dialog.
#' @return UI tags with a shared dependency loaded only when used.
#' @examples
#' glass_dashboard(
#'   Traffic = shiny::plotOutput("traffic"),
#'   Sales = shiny::tableOutput("sales"),
#'   id = "overview", persist = TRUE
#' )
#' glass_shortcut(shiny::actionButton("flag", "Flag"), "Mod+Enter")
#' @export
glass_dashboard <- function(..., id = NULL, label = "Dashboard", columns = 2L,
                            keys = NULL, persist = FALSE) {
  if (!is.numeric(columns) || length(columns) != 1L || !columns %in% 1:4) {
    stop("Choose from 1 to 4 columns.", call. = FALSE)
  }
  .sg_layout(list(...), "dashboard", id, label, columns, keys, persist)
}

#' @rdname glass_dashboard
#' @export
glass_shortcut <- function(control, key) {
  if (!is.character(key) || length(key) != 1L || is.na(key) ||
      !grepl("^Mod[+](Shift[+])?([A-Za-z0-9/]|Enter)$", key)) {
    stop("Use a shortcut such as Mod+Enter or Mod+Shift+Enter.", call. = FALSE)
  }
  htmltools::div(.sg_workspace_dependency(), class = "sg-key-command",
                 `data-sg-chord` = key, control)
}

.sg_layout <- function(children, kind, id, label, columns, keys, persist) {
  n <- length(children)
  if (!n) stop("Add at least one item.", call. = FALSE)
  if (!is.logical(persist) || length(persist) != 1L || is.na(persist)) {
    stop("persist must be TRUE or FALSE.", call. = FALSE)
  }
  if ((!is.null(id) || persist) &&
      (!is.character(id) || length(id) != 1L || is.na(id) || !nzchar(id) || grepl("[[:space:]]", id))) {
    stop("Supply a unique layout id without spaces.", call. = FALSE)
  }
  if (is.null(keys)) keys <- names(children)
  if (!persist && is.null(keys)) keys <- paste("Item", seq_len(n))
  if (!is.character(keys) || length(keys) != n || anyNA(keys) ||
      any(!nzchar(trimws(keys))) || anyDuplicated(keys)) {
    stop("Use a unique key for every item.", call. = FALSE)
  }
  group <- if (kind == "toolbar") "sg-layout-list sg-toolbar sg-group" else "sg-layout-list"
  htmltools::div(
    .sg_workspace_dependency(), id = id, class = paste("sg-layout", paste0("sg-layout-", kind)),
    `data-sg-columns` = if (!is.null(columns)) as.character(columns), `data-sg-save` = if (persist) "true",
    role = "group", `aria-label` = label,
    htmltools::div(class = group, lapply(seq_len(n), function(i) {
      htmltools::div(class = "sg-layout-item", `data-sg-key` = keys[[i]], children[[i]])
    }))
  )
}

.sg_workspace_dependency <- function() {
  htmltools::htmlDependency(
    name = "shinyglass-workspace", version = as.character(utils::packageVersion("shinyglass")),
    src = system.file("js", "min", package = "shinyglass"),
    script = "glass-workspace.js", stylesheet = "glass-workspace.css", all_files = FALSE
  )
}
