pkgload::load_all("../../..", quiet = TRUE)
library(shiny)
library(bslib)
library(shinyglass)

base <- bs_theme(version = 5, primary = "#30548f", base_font = "Georgia",
                 "btn-font-weight" = 650, "card-spacer-x" = "1.5rem")
ui <- glass(page_navbar(
  title = "Host theme", id = "pages", theme = base,
  nav_panel("Overview",
    layout_sidebar(
      sidebar = sidebar(input_dark_mode(id = "appearance", mode = "light"),
        textInput("name", "Project", "Forecast"),
        actionButton("refresh", "Change theme", class = "btn-primary")),
      layout_columns(
        value_box("Active work", textOutput("current", inline = TRUE)),
        card(id = "outer", full_screen = TRUE, card_header("Work items"),
             card(id = "inner", "Nested detail")), col_widths = c(5, 7)),
      layout_column_wrap(
        width = 1/2,
        accordion(accordion_panel("Schedule", "Next month"),
                  accordion_panel("People", "Four teams"), id = "details"),
        navset_card_pill(nav_panel("Map", "North"), nav_panel("List", "South"), id = "mode"))
    )),
  nav_panel("Tables", card("Tables"))
))
server <- function(input, output, session) {
  output$current <- renderText(input$name)
  observeEvent(input$refresh, {
    theme <- bs_theme_update(session$getCurrentTheme(), primary = "#9e305e",
                             base_font = "Verdana", "btn-font-weight" = 500)
    session$setCurrentTheme(theme)
  })
}
runApp(shinyApp(ui, server), host = "127.0.0.1", port = 3954, launch.browser = FALSE)
