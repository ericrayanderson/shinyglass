if (!identical(Sys.getenv("SG_USE_INSTALLED"), "true")) {
  pkgload::load_all("../../..", quiet = TRUE)
}
library(shiny)
ui <- fluidPage(
  title = "Local diagnostics", lang = "en",
  h1("Private sample"),
  textInput("private_account", "Your name", "PRIVATE-VALUE"),
  textOutput("echo"),
  shinyglass::glass_diagnostics(),
  # Deliberately unnamed and low-contrast test fixtures.
  tags$button(id = "missing_name", type = "button", style = "width:32px;height:32px"),
  tags$button(id = "unreadable", type = "button", style = paste(
    "color:#aaa!important;background:white!important;",
    "filter:none!important;backdrop-filter:none!important;text-shadow:none!important"
  ), "Fixture")
)
server <- function(input, output, session) {
  output$echo <- renderText(input$private_account)
}
app <- shinyglass::glass_app(ui, server, primary = "#006747", density = "compact")
runApp(app, host = "127.0.0.1", port = 4195, launch.browser = FALSE)
