library(shiny)
library(bslib)

# Fictional aggregate enrollment counts. No participant data.
sites <- data.frame(
  Site = c("Harbor", "Park", "Grove", "Hill", "Lake"),
  Region = c("Coast", "Inland", "Inland", "Inland", "Coast"),
  Enrolled = c(30, 24, 15, 32, 25),
  Goal = c(30, 40, 30, 40, 40)
)

ui <- page_navbar(
  title = "Study progress", id = "view", fillable = FALSE,
  nav_panel("Enrollment", icon = icon("chart-simple"),
    layout_columns(col_widths = c(4, 8),
      card(card_header("Recruitment"),
           radioButtons("area", "Region", c("All", "Coast", "Inland"), inline = TRUE),
           checkboxInput("active", "Still enrolling"),
           h2(textOutput("count", inline = TRUE)), textOutput("pending")),
      card(card_header("Progress by site"), uiOutput("progress"))
    ),
    tags$small("Sample data for a fictional study")
  ),
  nav_panel("Sites", icon = icon("building"),
    card(card_header("All study sites"), tableOutput("directory")))
)

server <- function(input, output, session) {
  current <- reactive({
    region <- input$area == "All" | sites$Region == input$area
    sites[region & (!input$active | sites$Enrolled < sites$Goal), ]
  })
  output$count <- renderText(paste(sum(current()$Enrolled), "of", sum(current()$Goal)))
  output$pending <- renderText(paste(sum(current()$Goal - current()$Enrolled), "places open"))
  output$progress <- renderUI({
    x <- current()
    lapply(seq_len(nrow(x)), function(i) {
      percent <- round(100 * x$Enrolled[i] / x$Goal[i])
      div(style = "padding:.7rem 0",
          div(style = "display:flex;justify-content:space-between",
              strong(x$Site[i]), span(paste(x$Enrolled[i], "of", x$Goal[i]))),
          div(style = "background:#89899433;border-radius:1rem;margin-top:.5rem",
              div(style = sprintf("height:12px;border-radius:1rem;width:%d%%;background:%s",
                                  percent, if (percent == 100) "#16a477" else "#3385ed"))))
    })
  })
  output$directory <- renderTable(sites, digits = 0)
}

shinyglass::glass_app(ui, server)
