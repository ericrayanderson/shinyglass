library(shiny)
library(bslib)
library(ggplot2)
library(shinyglassviz)

ui <- page_fluid(
  lang = "en",
  titlePanel("New York air quality"),
  p("Daily readings from May to September 1973, from the R airquality data."),
  layout_columns(
    selectInput("month", "Month", setNames(5:9, month.name[5:9]), selectize = FALSE, width = "100%"),
    selectInput("day", "Ozone reading", c("Peak ozone" = "peak"), selectize = FALSE, width = "100%")
  ),
  layout_columns(
    card(
      card_header("Daily high temperature"),
      plotOutput("weather", height = 285),
      card_footer(textOutput("summary"))
    ),
    card(
      card_header("Ozone and temperature"),
      plotOutput("relation", height = 285, click = "pick"),
      card_footer(
        div(class = "d-flex align-items-center justify-content-between gap-2 flex-wrap",
            textOutput("nearest"), downloadButton("save", "Save PNG"))
      )
    )
  ),
  tags$details(tags$summary("Daily readings"), tableOutput("readings"))
)

server <- function(input, output, session) {
  days <- reactive(subset(airquality, Month == as.integer(req(input$month))))
  pairs <- reactive(subset(days(), !is.na(Ozone)))
  observeEvent(input$month, {
    labels <- paste(month.name[as.integer(input$month)], pairs()$Day)
    updateSelectInput(session, "day", choices = c("Peak ozone" = "peak",
                      setNames(pairs()$Day, labels)), selected = "peak")
  })
  observeEvent(input$pick, {
    point <- nearPoints(pairs(), input$pick, xvar = "Temp", yvar = "Ozone",
                        maxpoints = 1, threshold = Inf)
    if (nrow(point)) updateSelectInput(session, "day", selected = as.character(point$Day))
  })
  reading <- reactive({
    p <- pairs()
    index <- match(input$day, as.character(p$Day))
    if (!length(index) || is.na(index)) index <- which.max(p$Ozone)
    p[index, ]
  })
  relation <- reactive({
    chart <- ggplot(pairs(), aes(Temp, Ozone))
    if (packageVersion("ggplot2") >= "4.0.0") {
      chart <- chart + geom_point(size = 2.5)
    } else {
      ink <- shinyglass::glass_plot_colors(input = input)$ink
      chart <- chart + geom_point(size = 2.5, colour = ink)
    }
    chart +
      geom_point(data = reading(), shape = 1, colour = "#0984DA", size = 5.8, stroke = 1.4) +
      labs(x = "High temperature (F)", y = "Ozone (ppb)")
  })

  output$weather <- render_glass_plot({
    d <- days()
    par(mar = c(4, 4, 1, 1))
    plot(d$Day, d$Temp, type = "o", pch = 19, bty = "n", las = 1,
         xlab = "Day of month", ylab = "High temperature (F)")
  }, alt = "Daily high temperatures by day of the selected month.")

  output$relation <- render_glass_plot(relation(),
    alt = "Ozone readings plotted against daily high temperature.")
  output$summary <- renderText({
    paste(nrow(days()), "days. Highest reading", max(days()$Temp), "F.")
  })
  output$nearest <- renderText({
    p <- reading()
    paste(if (identical(input$day, "peak")) "Peak ozone" else "Selected reading",
          p$Ozone, "ppb on", month.name[p$Month], p$Day)
  })
  output$readings <- renderTable({
    data.frame(Day = days()$Day, High_F = days()$Temp, Ozone_ppb = days()$Ozone)
  }, digits = 0, na = "Missing")
  output$save <- downloadHandler(
    filename = function() "ozone.png",
    content = function(path) save_glass_plot(path, relation(), format = "png", res = 120)
  )
}
shinyglass::glass_app(ui, server)
