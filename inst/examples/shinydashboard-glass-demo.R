# Install shinydashboard, then run this file as an ordinary Shiny app.
library(shiny)

ui <- shinydashboard::dashboardPage(
  shinydashboard::dashboardHeader(title = "Air quality"),
  shinydashboard::dashboardSidebar(
    selectInput("month", "Month", setNames(5:9, month.name[5:9]), 7),
    checkboxInput("trend", "Show average", TRUE)
  ),
  shinydashboard::dashboardBody(
    fluidRow(shinydashboard::box(title = "Daily temperature", width = 12, plotOutput("trend_plot"))),
    fluidRow(shinydashboard::box(title = "Recent readings", width = 12, tableOutput("readings")))
  )
)
server <- function(input, output, session) {
  series <- reactive(datasets::airquality[datasets::airquality$Month == input$month, ])
  output$trend_plot <- renderPlot({
    d <- series()
    plot(d$Day, d$Temp, type = "l", col = "#0066cc", lwd = 3, bty = "n",
         xlab = "Day", ylab = "Temperature (F)")
    if (isTRUE(input$trend)) abline(h = mean(d$Temp), lty = 2, col = "#a35200")
  }, bg = "white")
  output$readings <- renderTable(tail(series()[c("Day", "Temp", "Wind", "Ozone")]))
}

shinyglass::glass_app(ui, server)
