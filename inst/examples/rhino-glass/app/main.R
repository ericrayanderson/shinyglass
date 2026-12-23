box::use(
  bslib[card, card_header, page_sidebar, sidebar],
  shiny[moduleServer, NS, renderTable, renderText, selectInput, tableOutput, textOutput],
  shinyglass[glass]
)

#' @export
ui <- function(id) {
  ns <- NS(id)
  page_sidebar(
    title = "Fuel economy",
    sidebar = sidebar(selectInput(ns("cyl"), "Cylinders", c(4, 6, 8))),
    card(card_header(textOutput(ns("count"))), tableOutput(ns("cars")))
  ) |> glass()
}

#' @export
server <- function(id) {
  moduleServer(id, function(input, output, session) {
    cars <- shiny::reactive(datasets::mtcars[datasets::mtcars$cyl == input$cyl, ])
    output$count <- renderText(paste(nrow(cars()), "models"))
    output$cars <- renderTable(cars()[c("mpg", "hp", "wt")], rownames = TRUE)
  })
}
