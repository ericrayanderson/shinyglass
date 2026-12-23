#' Navigation and toolbars
#'
#' These components use ordinary Shiny IDs and native buttons. Use [shiny::NS()]
#' on input IDs inside modules. Use [shiny::updateRadioButtons()] for the
#' tab bar or segmented control. Pass [bslib::nav_panel()] children to the
#' navigation stack. A command palette filters action buttons by label.
#'
#' @param ... Child tags, or nav panels in a navigation stack.
#' @param label Accessible name or visible input label.
#' @param inputId Shiny input ID.
#' @param choices Choices as in [shiny::radioButtons()].
#' @param selected Initially selected value.
#' @param title Visible heading.
#' @param open Initially expand the inspector.
#' @param value,placeholder Initial search text and empty field hint.
#' @param trigger Button caption.
#' @param customize Offer controls for hiding and reordering toolbar items.
#' @param id,keys,persist Layout settings as in [glass_dashboard()].
#' @param shortcut Enable `Ctrl+K` or `Command+K` for this palette.
#' @return UI tags for a glass themed Shiny page.
#' @examples
#' glass_toolbar(glass_search_field("q"), glass_segmented_control("period",
#'   "Period", c("Week", "Month")))
#' glass_command_palette(shiny::actionButton("save", "Save document"))
#' @export
glass_toolbar <- function(..., label = "Tools", customize = FALSE, id = NULL,
                          keys = NULL, persist = FALSE) {
  if (!is.logical(customize) || length(customize) != 1L || is.na(customize)) {
    stop("customize must be TRUE or FALSE.", call. = FALSE)
  }
  if (customize) return(.sg_layout(list(...), "toolbar", id, label, NULL, keys, persist))
  if (!identical(persist, FALSE) || !is.null(keys)) stop("Set customize = TRUE for layout options.")
  .sg_group("toolbar", label, ..., id = id)
}

.sg_group <- function(kind, label, ...) {
  htmltools::tags$div(class = paste("sg-group", paste0("sg-", kind)),
                      role = "group", `aria-label` = label, ...)
}

#' @rdname glass_toolbar
#' @export
glass_tabbar <- function(inputId, label, choices, selected = NULL) {
  htmltools::tags$nav(class = "sg-tabbar", `aria-label` = label,
    glass_segmented_control(inputId, label, choices, selected))
}

#' @rdname glass_toolbar
#' @export
glass_segmented_control <- function(inputId, label, choices, selected = NULL) {
  htmltools::div(class = "sg-choices sg-segments",
    shiny::radioButtons(inputId, label, choices, selected = selected, inline = TRUE))
}

#' @rdname glass_toolbar
#' @export
glass_navigation_stack <- function(..., inputId = NULL, selected = NULL) {
  htmltools::div(class = "sg-stack", bslib::navset_tab(..., id = inputId, selected = selected))
}

#' @rdname glass_toolbar
#' @export
glass_inspector <- function(..., title = "Inspector", open = TRUE) {
  htmltools::tags$details(class = "sg-inspector", open = if (open) NA,
    htmltools::tags$summary(title), ...)
}

#' @rdname glass_toolbar
#' @export
glass_command_palette <- function(..., trigger = "Commands", shortcut = FALSE) {
  .sg_dialog("commands", trigger, "Commands",
    htmltools::tags$input(type = "search", class = "sg-command-query", autocomplete = "off",
                         placeholder = "Find a command", `aria-label` = "Find a command"),
    htmltools::div(class = "sg-command-items", ...),
    shortcut = shortcut)
}

#' @rdname glass_toolbar
#' @export
glass_search_field <- function(inputId, label = "Search", value = "", placeholder = "") {
  htmltools::div(class = "sg-search", shiny::textInput(inputId, label, value, placeholder = placeholder))
}

#' @rdname glass_toolbar
#' @export
glass_breadcrumbs <- function(..., label = "Breadcrumb") {
  items <- list(...)
  htmltools::tags$nav(class = "sg-breadcrumbs", `aria-label` = label,
    htmltools::tags$ol(lapply(seq_along(items), function(i) {
      htmltools::tags$li(`aria-current` = if (i == length(items)) "page", items[[i]])
    })))
}

#' @rdname glass_toolbar
#' @export
glass_floating_menu <- function(..., trigger = "Menu") {
  htmltools::tags$details(class = "sg-menu", htmltools::tags$summary(trigger),
    htmltools::div(class = "sg-menu-body", ...))
}

#' @rdname glass_toolbar
#' @export
glass_dock <- function(..., label = "Quick actions") {
  .sg_group("dock", label, ...)
}

#' Glass input controls
#'
#' Sliders, steppers, pickers, dates, tokens and chips retain their standard
#' Shiny update functions. Color values are six-digit hex strings. Token
#' entry uses Selectize with creation enabled. Validate user input on the server.
#'
#' @param inputId Shiny input ID, namespaced inside a module.
#' @param label Input label.
#' @param value Initial value. Range sliders require a pair of values.
#' @param min,max,step Input limits and increment.
#' @param choices,selected Available and initially selected values.
#' @param multiple Allow multiple values.
#' @param start,end Initial dates.
#' @return A Shiny input.
#' @examples
#' glass_switch("grid", "Show grid")
#' glass_range_slider("prices", "Price", 0, 100, c(10, 80))
#' @export
glass_switch <- function(inputId, label, value = FALSE) {
  htmltools::div(class = "sg-switch", shiny::checkboxInput(inputId, label, value))
}

#' @rdname glass_switch
#' @export
glass_slider <- function(inputId, label, min, max, value, step = NULL) {
  htmltools::div(class = "sg-slider", shiny::sliderInput(inputId, label, min, max, value, step = step))
}

#' @rdname glass_switch
#' @export
glass_range_slider <- function(inputId, label, min, max, value, step = NULL) {
  if (length(value) != 2L || anyNA(value) || value[1] > value[2]) stop("Use an ordered pair of values.")
  glass_slider(inputId, label, min, max, value, step)
}

#' @rdname glass_switch
#' @export
glass_stepper <- function(inputId, label, value = 0, min = NA, max = NA, step = 1) {
  htmltools::div(class = "sg-stepper", shiny::numericInput(inputId, label, value, min, max, step))
}

#' @rdname glass_switch
#' @export
glass_picker <- function(inputId, label, choices, selected = NULL, multiple = FALSE) {
  shiny::selectInput(inputId, label, choices, selected, multiple = multiple)
}

#' @rdname glass_switch
#' @export
glass_date_picker <- function(inputId, label, value = NULL) {
  shiny::dateInput(inputId, label, value = value)
}

#' @rdname glass_switch
#' @export
glass_date_range <- function(inputId, label, start = NULL, end = NULL) {
  shiny::dateRangeInput(inputId, label, start = start, end = end)
}

#' @rdname glass_switch
#' @export
glass_color_picker <- function(inputId, label, value = "#007aff") {
  .glass_assert_input_id(inputId)
  if (!is.character(value) || length(value) != 1L || !grepl("^#[A-Fa-f0-9]{6}$", value)) {
    stop("Expected a six-digit hex color.")
  }
  htmltools::tags$label(class = "sg-color", label,
    htmltools::tags$input(type = "color", value = value, `data-sg-picker` = inputId),
    htmltools::tags$input(id = inputId, type = "text", value = value, hidden = NA))
}

#' @rdname glass_switch
#' @export
glass_filter_chips <- function(inputId, label, choices, selected = NULL) {
  htmltools::div(class = "sg-choices sg-chips",
    shiny::checkboxGroupInput(inputId, label, choices, selected = selected, inline = TRUE))
}

#' @rdname glass_switch
#' @export
glass_token_input <- function(inputId, label, choices = character(), selected = NULL) {
  shiny::selectizeInput(inputId, label, choices, selected = selected, multiple = TRUE,
                        options = list(create = TRUE, persist = FALSE))
}

.sg_dialog <- function(kind, trigger, title, ..., shortcut = FALSE) {
  htmltools::div(class = "sg-dialog-host", `data-sg-shortcut` = if (shortcut) "true",
    htmltools::tags$button(type = "button", class = "sg-open", `aria-haspopup` = "dialog", trigger),
    htmltools::tags$dialog(class = paste("sg-dialog", paste0("sg-", kind)), `aria-label` = title,
      htmltools::tags$header(htmltools::tags$strong(title),
        htmltools::tags$button(class = "sg-close", type = "button", "Close")),
      ...))
}

#' Sheets, popovers and user feedback
#'
#' Sheets contain a trigger and native modal dialog. Place them inside the
#' page. Confirmation sends an action button click only on confirmation.
#' Use [shiny::renderUI()] to replace progress and feedback as work proceeds.
#'
#' @param ... Content tags.
#' @param trigger Opening caption, or a UI tag for popovers.
#' @param title Heading text.
#' @param message Description or status text.
#' @param duration Toast duration in seconds. Zero keeps it until dismissed.
#' @param value,max Progress and maximum, or NULL for indeterminate progress.
#' @param label Accessible name.
#' @param lines Number of placeholder lines.
#' @param inputId Action button ID.
#' @param confirm Confirmation caption.
#' @return Shiny UI tags.
#' @examples
#' glass_sheet(glass_switch("markers", "Markers"), title = "Map options")
#' glass_progress(35)
#' @export
glass_sheet <- function(..., trigger = "Open", title = "Details") {
  .sg_dialog("sheet", trigger, title, ...)
}

#' @rdname glass_sheet
#' @export
glass_bottom_sheet <- function(..., trigger = "Open", title = "Details") {
  .sg_dialog("bottom-sheet", trigger, title, ...)
}

#' @rdname glass_sheet
#' @export
glass_popover <- function(trigger, ..., title = NULL) {
  bslib::popover(trigger, ..., title = title)
}

#' @rdname glass_sheet
#' @export
glass_notification <- function(message, title = NULL) {
  htmltools::div(class = "sg-notification", role = "status", htmltools::tags$strong(title), message)
}

#' @rdname glass_sheet
#' @export
glass_toast <- function(message, duration = 0) {
  if (!is.numeric(duration) || length(duration) != 1L || !is.finite(duration) || duration < 0) {
    stop("Use a non-negative duration in seconds.")
  }
  htmltools::div(class = "sg-toast", role = "status", `data-sg-duration` = duration,
    message, htmltools::tags$button(class = "sg-dismiss", type = "button", "Dismiss"))
}

#' @rdname glass_sheet
#' @export
glass_progress <- function(value = NULL, max = 100, label = "Progress") {
  if (length(max) != 1L || !is.finite(max) || max <= 0 ||
      (!is.null(value) && (length(value) != 1L || !is.finite(value) || value < 0 || value > max))) {
    stop("Progress must be between zero and a positive maximum.")
  }
  htmltools::tags$progress(class = "sg-progress", `aria-label` = label, value = value, max = max)
}

#' @rdname glass_sheet
#' @export
glass_skeleton <- function(lines = 3, label = "Loading") {
  if (length(lines) != 1 || !is.finite(lines) || lines < 1 || lines > 100 || lines != floor(lines)) {
    stop("Use 1 to 100 placeholder lines.")
  }
  htmltools::div(class = "sg-skeleton", role = "status", `aria-label` = label,
                 lapply(seq_len(lines), function(i) htmltools::tags$span()))
}

#' @rdname glass_sheet
#' @export
glass_empty_state <- function(title = "No results", message = NULL, ...) {
  htmltools::div(class = "sg-empty", role = "status", htmltools::tags$strong(title), message, ...)
}

#' @rdname glass_sheet
#' @export
glass_error_state <- function(message, title = "Something went wrong", ...) {
  htmltools::div(class = "sg-error", role = "alert", htmltools::tags$strong(title), message, ...)
}

#' @rdname glass_sheet
#' @export
glass_confirmation_dialog <- function(inputId, trigger, title, message, confirm = "Confirm") {
  .sg_dialog("confirm", trigger, title, htmltools::tags$p(message),
             shiny::actionButton(inputId, confirm, class = "sg-confirm-action"))
}

#' Analytical displays
#'
#' Present measurements with units, explicitly labeled trends, compact
#' line charts, legends and activity histories. A trend compares against
#' a previous observation in the same units. A small line chart is a static
#' SVG with a textual alternative.
#'
#' @param label,title Heading, label or text alternative.
#' @param value,previous Current and previous measurements.
#' @param unit Optional unit suffix.
#' @param ... Children of the group or summary.
#' @param values Finite numeric observations.
#' @param area Shade between the line and zero. With shading, the scale
#'   always includes zero.
#' @param labels,colors Legend labels and matching hex colors.
#' @param items Events in display order.
#' @param status Status category.
#' @return Shiny UI tags.
#' @examples
#' glass_metric_group(glass_metric("Visits", 240, previous = 210))
#' glass_sparkline(c(1, 4, 2, 6), "Weekly visits")
#' @export
glass_metric <- function(label, value, unit = NULL, previous = NULL) {
  htmltools::div(class = "sg-metric",
    htmltools::tags$span(label),
    htmltools::tags$strong(class = "sg-numeric", value, htmltools::tags$small(unit)),
    if (!is.null(previous)) glass_trend(value, previous, unit))
}

#' @rdname glass_metric
#' @export
glass_metric_group <- function(..., label = "Key figures") {
  .sg_group("metrics", label, ...)
}

#' @rdname glass_metric
#' @export
glass_sparkline <- function(values, label = "Trend", area = FALSE) {
  if (!is.numeric(values) || length(values) < 2L || any(!is.finite(values))) {
    stop("At least two finite numbers are required.")
  }
  if (!is.logical(area) || length(area) != 1L || is.na(area)) {
    stop("area must be TRUE or FALSE.")
  }
  bounds <- range(values, if (area) 0)
  span <- diff(bounds)
  scale_y <- function(x) {
    if (span == 0) rep(16, length(x)) else 30 - 28 * ((x - bounds[1]) / span)
  }
  y <- scale_y(values)
  points <- paste(sprintf("%.2f,%.2f", seq(2, 118, length.out = length(values)), y), collapse = " ")
  htmltools::tags$svg(viewBox = "0 0 120 32", class = "sg-sparkline", role = "img",
    `aria-label` = paste(label, paste(values, collapse = ", ")),
    if (area) htmltools::tag("polygon", list(
      points = sprintf("2,%.2f %s 118,%.2f", scale_y(0), points, scale_y(0)),
      fill = "currentColor", `fill-opacity` = ".12")),
    htmltools::tag("polyline", list(points = points, fill = "none", stroke = "currentColor",
                                    `stroke-width` = 2, `stroke-linejoin` = "round")))
}

#' @rdname glass_metric
#' @export
glass_trend <- function(value, previous, unit = NULL) {
  if (!is.numeric(value) || !is.numeric(previous) || length(value) != 1L ||
      length(previous) != 1L || !is.finite(value - previous)) stop("Use two finite numbers.")
  delta <- value - previous
  direction <- if (delta > 0) "Up" else if (delta < 0) "Down" else "Unchanged"
  htmltools::tags$span(class = "sg-trend sg-numeric", direction, " ", abs(delta), unit)
}

#' @rdname glass_metric
#' @export
glass_legend <- function(labels, colors) {
  if (length(labels) != length(colors) || !all(grepl("^#[0-9a-fA-F]{6}$", colors))) {
    stop("Supply one six-digit hex color for each label.")
  }
  htmltools::tags$ul(class = "sg-legend", lapply(seq_along(labels), function(i) {
    htmltools::tags$li(htmltools::tags$span(style = paste0("background:", colors[i]),
                                            `aria-hidden` = "true"), labels[[i]])
  }))
}

#' @rdname glass_metric
#' @export
glass_filter_bar <- function(..., label = "Filters") {
  .sg_group("filters", label, ...)
}

#' @rdname glass_metric
#' @export
glass_summary <- function(title, ...) {
  htmltools::tags$section(class = "sg-summary", htmltools::tags$h3(title), ...)
}

.sg_events <- function(kind, items, label) {
  htmltools::tags$ol(class = paste0("sg-", kind), `aria-label` = label,
                     lapply(items, function(item) htmltools::tags$li(item)))
}

#' @rdname glass_metric
#' @export
glass_activity_feed <- function(items, label = "Activity") {
  .sg_events("feed", items, label)
}

#' @rdname glass_metric
#' @export
glass_timeline <- function(items, label = "Timeline") {
  .sg_events("timeline", items, label)
}

#' @rdname glass_metric
#' @export
glass_status_badge <- function(label, status = c("neutral", "success", "warning", "danger")) {
  htmltools::tags$span(class = "sg-badge", `data-sg-status` = match.arg(status), label)
}
