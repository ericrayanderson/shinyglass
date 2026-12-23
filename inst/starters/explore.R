library(shiny)
library(bslib)

# Two weeks of sample bike rentals from three stations.
rides <- expand.grid(Day = 1:14, Station = c("Campus", "Harbor", "Square"),
                     stringsAsFactors = FALSE)
rides$Rentals <- 18L + (seq_len(nrow(rides)) * 17L) %% 53L
rides$Minutes <- 8L + (seq_len(nrow(rides)) * 11L) %% 20L

ui <- page_navbar(
  title = "Bike share", id = "view", fillable = FALSE,
  nav_panel("Explore", icon = icon("bicycle"),
    layout_sidebar(
      sidebar = sidebar(
        checkboxGroupInput("stations", "Stations", unique(rides$Station), unique(rides$Station)),
        sliderInput("days", "Day range", 1, 14, c(1, 14), step = 1),
        selectInput("sort", "Sort by", c("Rentals", "Minutes", "Day"), selectize = FALSE),
        checkboxInput("desc", "Highest first", TRUE)
      ),
      layout_columns(value_box("Records", textOutput("count")),
                     value_box("Rentals", textOutput("total")),
                     value_box("Mean ride", textOutput("duration"))),
      card(card_header("First eight matches"), tableOutput("preview"), textOutput("empty"))
    )
  ),
  nav_panel("Data", icon = icon("table"),
    card(card_header("All matching rides"),
         p("Each row is one station day. Minutes is the average length of a rental."),
         downloadButton("csv", "Download selection"), tableOutput("all_rows")))
)

server <- function(input, output, session) {
  filtered <- reactive({
    x <- subset(rides, Station %in% input$stations & Day >= input$days[1] & Day <= input$days[2])
    x[order(x[[input$sort]], decreasing = input$desc), ]
  })
  output$count <- renderText(nrow(filtered()))
  output$total <- renderText(sum(filtered()$Rentals))
  output$duration <- renderText({
    x <- filtered()
    if (nrow(x)) sprintf("%.1f min", weighted.mean(x$Minutes, x$Rentals)) else "N/A"
  })
  output$empty <- renderText(if (!nrow(filtered())) "Choose at least one station.")
  output$preview <- renderTable(head(filtered(), 8), digits = 0)
  output$all_rows <- renderTable(filtered(), digits = 0)
  output$csv <- downloadHandler("rides.csv", function(file) {
    write.csv(filtered(), file, row.names = FALSE)
  })
}

shinyglass::glass_app(ui, server)
