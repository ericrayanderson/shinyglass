# In a generated golem package keep app_ui and app_server in R/ and make
# the single change in run_app(). Kept together here for shiny::runApp().
app_ui <- function(request) {
  shiny::fluidPage(
    shiny::titlePanel(golem::get_golem_options("title")),
    shiny::sidebarLayout(
      shiny::sidebarPanel(
        shiny::selectInput("group", "Species", levels(iris$Species)),
        shiny::checkboxInput("petals", "Measure petals", TRUE)
      ),
      shiny::mainPanel(shiny::textOutput("result"), shiny::plotOutput("scatter"))
    )
  )
}

app_server <- function(input, output, session) {
  flowers <- shiny::reactive(iris[iris$Species == input$group, ])
  output$result <- shiny::renderText(paste(nrow(flowers()), input$group, "flowers"))
  output$scatter <- shiny::renderPlot({
    d <- flowers()
    x <- if (input$petals) 3:4 else 1:2
    plot(d[, x], pch = 19, col = "#007AFF", bty = "n")
  })
}

run_app <- function(title = "Field notes") {
  golem::with_golem_options(
    app = shinyglass::glass_app(app_ui, app_server),
    golem_opts = list(title = title)
  )
}
run_app()
