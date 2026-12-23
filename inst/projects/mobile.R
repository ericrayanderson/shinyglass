library(shiny)
library(bslib)
library(shinyglass)

# Illustrative walks. No location, activity or route data is collected.
walks <- list(
  "Harbor walk" = list(km = 3, heights = c(3, 5, 8, 14, 8, 16, 12, 6, 3)),
  "Quarry loop" = list(km = 6, heights = c(8, 31, 29, 68, 52, 88, 79, 41, 8)),
  "Pine ridge" = list(km = 8, heights = c(52, 105, 139, 121, 156, 225, 180, 96, 52))
)
ui <- page_navbar(
  title = "Day hikes", id = "view", fillable = FALSE, lang = "en",
  header = tagList(
    glass_mobile(installable = TRUE),
    tags$head(tags$link(rel = "stylesheet", href = "hikes.css"))
  ),
  nav_panel("Routes", icon = glass_icon("map"),
    div(class = "hikes",
      tags$img(class = "coast", src = "coast.svg", alt = "", width = 800, height = 360),
      card(
        glass_segmented_control("route", "Choose a walk",
                                setNames(names(walks), c("Harbor", "Quarry", "Ridge"))),
        uiOutput("summary")
      ),
      card(card_header("Elevation profile"), uiOutput("profile"))
    )
  ),
  nav_panel("Plan", icon = glass_icon("clock"),
    div(class = "hikes",
      card(
        card_header(textOutput("title")),
        sliderInput("pace", "Minutes per kilometer", 10, 30, 15, step = 1, width = "100%"),
        numericInput("breaks", "Rest time in minutes", 10, min = 0, max = 240),
        uiOutput("duration"),
        tags$small("Walking time plus stops. This example uses fictional trails.")
      )
    )
  )
)

server <- function(input, output, session) {
  walk <- reactive(walks[[req(input$route)]])
  output$summary <- renderUI({
    glass_metric_group(
      glass_metric("Distance", walk()$km, "km"),
      glass_metric("Ascent", sum(pmax(0, diff(walk()$heights))), "m")
    )
  })
  output$profile <- renderUI({
    h <- walk()$heights
    tagList(
      glass_sparkline(h, label = "Sample elevations in meters", area = TRUE),
      tags$small(sprintf("%s rises from %d to %d m", input$route, min(h), max(h)))
    )
  })
  output$title <- renderText(paste(input$route, "itinerary"))
  output$duration <- renderUI({
    validate(need(is.finite(input$breaks) && input$breaks >= 0 && input$breaks <= 240,
                  "Choose a rest time from 0 to 240 minutes."))
    glass_metric("Total time", walk()$km * input$pace + input$breaks, "min")
  })
}

glass_app(ui, server)
