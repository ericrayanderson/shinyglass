# A mobile-first Shiny starter. Run with shiny::runApp("touch-dashboard.R").
library(shiny)
library(bslib)
library(shinyglass)

trips <- data.frame(
  day = rep(as.Date("2026-06-01") + 0:13, 3),
  path = rep(c("River", "Marsh", "Hill"), each = 14),
  visits = c(128,139,118,146,159,193,216,142,120,155,181,165,210,239,
             72,84,66,86,79,114,98,88,75,73,90,93,124,141,
             118,95,88,112,97,164,173,101,99,90,124,146,191,195)
)
ui <- page_navbar(
  title = "Trail counts", id = "section", fillable = FALSE,
  theme = glass_theme(preset = "auto", design = "adaptive", controls = TRUE),
  header = glass_mobile(swipe = TRUE),
  nav_panel("Today", icon = glass_icon("chart"),
    layout_sidebar(
      sidebar = sidebar(id = "options", title = "Route",
        radioButtons("path", "Trail", unique(trips$path)),
        checkboxInput("show_mean", "Show daily mean", TRUE)),
      div(class = "trail-swipe", h2(textOutput("name", inline = TRUE)),
          "Pedestrian counts from the last two weeks."),
      glass_metric_group(
        glass_metric("Today", textOutput("visits", inline = TRUE)),
        glass_metric("Daily mean", textOutput("average", inline = TRUE))),
      card(card_header("Daily counts"),
           plotOutput("trend", height = "225px")),
      actionButton("view", "View log", icon = glass_icon("table"))
    )
  ),
  nav_panel("Log", icon = glass_icon("list"), h2("Trail log"),
    glass_toolbar(dateRangeInput("dates", "Observation window", min(trips$day), max(trips$day))),
    tableOutput("log")),
  nav_panel("About", icon = glass_icon("info"), h2("About these counts"),
    p("This example uses simulated trail counts. No location data is collected."),
    tags$small(textOutput("current", inline = TRUE)))
)
server <- function(input, output, session) {
  route <- reactive(trips[trips$path == req(input$path), ])
  output$name <- renderText(paste(input$path, "walk"))
  output$visits <- renderText(tail(route()$visits, 1))
  output$average <- renderText(round(mean(route()$visits), 1))
  output$trend <- renderPlot({
    series <- route()$visits
    par(mar = c(3, 3, .25, .25), mgp = c(2, .7, 0))
    plot(route()$day, series, type = "o", lwd = 2, pch = 16, col = "#2469bf",
         xlab = "", ylab = "", bty = "n")
    if (isTRUE(input$show_mean)) abline(h = mean(series), lty = 2)
  }, alt = "Daily counts for the selected trail. Exact numbers are in Log.")
  output$log <- renderTable({
    bounds <- req(input$dates)
    d <- route()
    d <- d[d$day >= bounds[1] & d$day <= bounds[2], ]
    d$day <- format(d$day)
    d
  }, colnames = TRUE, digits = 0)
  output$current <- renderText(paste(input$section, input$path))
  observeEvent(input$view, nav_select("section", "Log"))
}
shinyApp(ui, server)
