pkgload::load_all("../../..", quiet = TRUE)
library(shiny)
ui <- fluidPage(
  titlePanel("Orchard survey"),
  sidebarLayout(
    sidebarPanel(textInput("tree", "Tree", "Elm"), actionButton("save", "Record")),
    mainPanel(textOutput("status"))
  )
)
server <- function(input, output, session) {
  output$status <- renderText(paste(input$tree, input$save))
}
app <- shinyglass::glass_app(ui, server, strategy = "static")
runApp(app, host = "127.0.0.1", port = 3971, launch.browser = FALSE)
