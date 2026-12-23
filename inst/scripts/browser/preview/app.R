library(shiny)
library(bslib)

ui <- page_navbar(
  title = readLines("title.txt"),
  header = tags$link(rel = "stylesheet", href = "accent.css"),
  nav_panel("Run", actionButton("step", "Next stop"), textOutput("where")),
  nav_panel("Plan", "Three stops")
)
server <- function(input, output, session) {
  output$where <- renderText(station(input$step))
}
shinyApp(ui, server)
