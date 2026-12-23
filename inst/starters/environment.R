library(shiny)
library(bslib)

# Illustrative daily river measurements in centimeters above the gauge datum.
readings <- list(
  Grove = c(32, 30, 34, 44, 62, 68, 87, 110, 101, 87, 78, 67, 61, 53),
  Valley = c(56, 54, 55, 57, 63, 68, 72, 79, 98, 112, 105, 87, 75, 67),
  Meadow = c(22, 27, 26, 27, 29, 36, 41, 45, 46, 51, 61, 60, 53, 39)
)
dates <- as.Date("2026-04-01") + 0:13

ui <- page_navbar(
  title = "River watch", id = "view", fillable = FALSE,
  nav_panel("Trends", icon = icon("water"),
    layout_columns(col_widths = c(8, 4),
      card(card_header("Water level"), h2(textOutput("today", inline = TRUE)),
           uiOutput("trend"), textOutput("over")),
      card(card_header("Monitoring"),
           radioButtons("station", "Station", names(readings)),
           sliderInput("level", "Reference level", 20, 120, 80, step = 5, post = " cm"),
           p("Simulated data from 1 to 14 April. The dashed line marks your reference."))
    )
  ),
  nav_panel("Readings", icon = icon("table"),
    card(card_header(textOutput("title")), tableOutput("daily")))
)

server <- function(input, output, session) {
  levels <- reactive(readings[[input$station]])
  output$today <- renderText(paste(input$station, tail(levels(), 1), "cm"))
  output$title <- renderText(paste(input$station, "daily levels"))
  output$daily <- renderTable(data.frame(Date = format(dates), Centimeters = levels()), digits = 0)
  output$over <- renderText(sprintf("%d days above %d cm", sum(levels() > input$level), input$level))
  output$trend <- renderUI({
    y <- 250 - 2 * levels()
    ref <- 250 - 2 * input$level
    points <- paste(10 + 40 * 0:13, y, sep = ",", collapse = " ")
    label <- sprintf("River level peaked at %d cm on April %d", max(levels()), which.max(levels()))
    HTML(sprintf('<svg viewBox="0 0 540 285" role="img" aria-label="%s" style="width:100%%">
      <defs><linearGradient id="water" x2="0" y2="1">
      <stop stop-color="#1689ef" stop-opacity=".5"/><stop offset="1" stop-color="#1689ef" stop-opacity=".05"/>
      </linearGradient></defs>
      <polygon points="10,250 %s 530,250" fill="url(#water)"/>
      <polyline points="%s" fill="none" stroke="#1689ef" stroke-width="5" stroke-linejoin="round"/>
      <path d="M10 %d h520" fill="none" stroke="currentColor" stroke-dasharray="6 7" stroke-width="2"/>
      <g fill="currentColor" font-size="19"><text x="10" y="277">Apr 1</text>
      <text x="530" y="277" text-anchor="end">Apr 14</text></g></svg>', label, points, points, ref))
  })
}

shinyglass::glass_app(ui, server)
