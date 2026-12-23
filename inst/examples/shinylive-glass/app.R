# Source on desktop or export this folder with shinylive::export().
# Only shiny and the local www/glass.css file are needed in WebAssembly.
library(shiny)

ui <- fluidPage(
  tags$head(tags$link(rel = "stylesheet", href = "glass.css")),
  tags$main(class = "sg-page",
    h1("Orchard survey"),
    div(class = "sg-toolbar",
      selectInput("variety", "Tree", paste("Tree", 1:5), selectize = FALSE, width = "10rem"),
      actionButton("next_tree", "Next tree")
    ),
    tags$section(class = "sg-content",
      h2(textOutput("heading")),
      plotOutput("growth", height = "270px"),
      tableOutput("readings")
    )
  )
)

server <- function(input, output, session) {
  index <- reactive(match(input$variety, paste("Tree", 1:5)))
  readings <- reactive({
    d <- datasets::Orange
    d[as.character(d$Tree) == index(), c("age", "circumference")]
  })
  observeEvent(input$next_tree, {
    updateSelectInput(session, "variety", selected = paste("Tree", index() %% 5 + 1))
  })
  output$heading <- renderText(paste(input$variety, "growth"))
  output$readings <- renderTable(readings(), digits = 0)
  output$growth <- renderPlot({
    d <- readings()
    par(mar = c(4, 4, 1, 1), las = 1)
    plot(d$age, d$circumference, type = "b", pch = 19, col = "#0064d8",
         lwd = 2, xlab = "Age in days", ylab = "Circumference in mm", bty = "n")
  }, bg = "white")
}

shinyApp(ui, server)
