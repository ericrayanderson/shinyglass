# Run with shiny::runApp(system.file("examples/component-gallery.R", package = "shinyglass"))
library(shiny)
library(bslib)
library(shinyglass)

periods <- c("Week", "Month", "Year")
regions <- c("North", "Central", "South")
section <- function(title, ...) {
  card(card_header(title), card_body(...))
}
ui <- page_fluid(
  title = "Glass gallery", lang = "en",
  theme = glass_theme(design = "adaptive", preset = "auto", controls = TRUE),
  tags$style("main.sg-gallery{max-width:72rem;margin:auto;padding:clamp(.75rem,2vw,2rem)}
    .sg-gallery .card{margin:0 0 1.25rem}.sg-gallery h1{font-size:2rem;margin:1.5rem 0}
    .sg-gallery .sg-group{margin-block:.75rem}.sg-gallery .sg-toast{bottom:4rem}
    .sg-gallery .sg-tabbar{position:static;margin:0}
    .sg-gallery .sg-dock{margin-top:1.25rem;position:static}
    .sg-gallery .sg-data-band{display:flex;flex-wrap:wrap;gap:1rem;align-items:center}
    .sg-gallery .sg-data-band .sg-legend{margin-inline-end:auto}
    .sg-gallery a[href='#gallery']{color:var(--sg-ink)}
    .sg-gallery .card-body{display:grid;gap:.65rem;align-content:start}
    .sg-gallery .card-header{padding-bottom:0!important}"),
  tags$main(class = "sg-gallery",
    glass_breadcrumbs(tags$a(href = "#gallery", "Library"), "Components"),
    tags$h1(id = "gallery", "Glass gallery"),
    glass_toolbar(
      glass_search_field("find", "Find a component", placeholder = "Try slider"),
      glass_command_palette(
        actionButton("reset", "Reset region"), actionButton("notify", "Show toast"),
        shortcut = TRUE),
      glass_floating_menu(glass_switch("showData", "Show analytics", TRUE), trigger = "View"),
      glass_sheet(glass_picker("region", "Region", regions), title = "Region", trigger = "Pick region"),
      glass_bottom_sheet(glass_filter_chips("compare", "Compare", regions), trigger = "Compare"),
      glass_popover(actionButton("help", "Help"), "Type a component name to see its R signature.")
    ),
    uiOutput("results"),
    glass_navigation_stack(
      nav_panel("Overview",
        conditionalPanel("input.showData",
          section("Performance",
            glass_metric_group(
              glass_metric("Revenue", 248, "k", 221),
              glass_metric("Orders", 1735, previous = 1789),
              glass_metric("On time", 98, "%", 98)
            ),
            glass_filter_bar(glass_segmented_control("period", "Period", periods),
                             glass_switch("forecast", "Include forecast")),
            textOutput("selection"),
            div(class = "sg-data-band",
            glass_sparkline(c(17, 22, 13, 25, 21, 32, 37), "Revenue"),
            glass_legend(c("Actual", "Forecast"), c("#006BCE", "#7E55B1")),
            glass_trend(37, 32, "k"),
            glass_status_badge("Reconciled", "success")),
            glass_tabbar("report", "Report", c("Revenue", "Orders", "Delivery"))
          )
        ),
        layout_columns(
          section("Recent activity", glass_activity_feed(c("Sasha shared a report", "Lee added a note"))),
          section("Milestones", glass_timeline(c("Draft", "Review", "Publication")))
        ),
        glass_summary("Summary", "All regional reports are current.")
      ),
      nav_panel("Inputs",
        section("Adjust the view",
          layout_columns(
            glass_slider("size", "Size", 1, 10, 3),
            glass_range_slider("cost", "Cost", 0, 500, c(50, 200)),
            glass_stepper("count", "Quantity", 1, min = 0),
            glass_date_picker("day", "Day"),
            glass_date_range("dates", "Reporting period"),
            glass_color_picker("ink", "Ink")
          ),
          glass_token_input("labels", "Labels", c("Urgent", "Final")),
          glass_inspector(verbatimTextOutput("values"), title = "Current values")
        )
      ),
      nav_panel("Feedback",
        section("Export", glass_progress(76), glass_notification("76 of 100 rows", "Exporting"),
          glass_skeleton(2), glass_empty_state(), glass_error_state("Sample error. Try another filter."),
          glass_confirmation_dialog("confirm", "Publish", "Publish this report?", "This example stays local."),
          textOutput("published")
        )
      ), inputId = "view"
    ),
    uiOutput("toast"),
    glass_dock(actionButton("overview", "Overview"), actionButton("inputs", "Inputs"),
               actionButton("feedback", "Feedback"))
  )
)
server <- function(input, output, session) {
  output$results <- renderUI({
    req(input$find)
    catalog <- grep("^glass_", getNamespaceExports("shinyglass"), value = TRUE)
    matches <- grep(tolower(input$find), catalog, fixed = TRUE, value = TRUE)
    if (!length(matches)) return(glass_empty_state())
    tags$pre(paste(vapply(sort(matches), function(name) {
      params <- names(formals(getExportedValue("shinyglass", name)))
      paste0(name, "(", paste(params, collapse = ", "), ")")
    }, character(1)), collapse = "\n"))
  })
  output$selection <- renderText(paste(input$region, input$period, input$report,
                                      if (isTRUE(input$forecast)) "with forecast"))
  output$values <- renderPrint(reactiveValuesToList(input)[c("size","cost","count","day","dates","ink","labels")])
  output$published <- renderText(paste("Confirmed", input$confirm, "times"))
  observeEvent(input$reset, updateSelectInput(session, "region", selected = "North"))
  output$toast <- renderUI({
    req(input$notify)
    glass_toast(paste("Saved local draft", input$notify), 8)
  })
  for (tab in c("Overview", "Inputs", "Feedback")) local({
    target <- tab
    observeEvent(input[[tolower(target)]], nav_select("view", target))
  })
}
shinyApp(ui, server)
