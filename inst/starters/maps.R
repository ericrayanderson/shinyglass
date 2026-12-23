library(shiny)
library(bslib)

# The harbor, paths and distances are illustrative. No map service is needed.
stops <- data.frame(
  Stop = c("Pier", "Market", "Garden", "Lookout"),
  x = c(95, 237, 365, 492), y = c(250, 227, 142, 85),
  km = c(0, 1.1, 2.2, 3.6),
  Note = c("Start at the ferry gate.", "Turn inland at the market.",
           "Take the path across the garden.", "Finish at the upper viewpoint.")
)

map <- function(i) {
  pins <- sprintf('<circle cx="%d" cy="%d" r="7" fill="white" stroke="#185ec7" stroke-width="4"/>',
                  stops$x, stops$y)
  active <- sprintf('<circle cx="%d" cy="%d" r="14" fill="#0075f5" stroke="white" stroke-width="5"/>',
                    stops$x[i], stops$y[i])
  HTML(paste0('<svg viewBox="0 0 580 354" role="img" aria-label="Harbor walk at ',
    stops$Stop[i], '" style="width:100%;border-radius:1.3rem">
    <rect width="580" height="354" fill="#edeae3"/>
    <path fill="#a3dfb0" d="M270 0H580V112L518 165L365 219L320 135L246 108Z"/>
    <path fill="#b2e3bd" d="M0 25H88V123H0ZM174 181H252V245H174Z"/>
    <path fill="none" stroke="white" stroke-width="9"
      d="M134 0V285M0 153H277L484 235M267 0V230L205 354M0 87H255M0 225H164V0M289 265L497 0M3 193L340 288"/>
    <path fill="#98d3f0" d="M0 280Q210 243 309 301T580 168V354H0Z"/>
    <path fill="none" stroke="#fff" stroke-width="13" d="M95 250L134 250V227H237L267 162L365 142L403 94L492 85"/>
    <path fill="none" stroke="#1672d7" stroke-width="7" d="M95 250L134 250V227H237L267 162L365 142L403 94L492 85"/>',
    paste(pins, collapse = ""), active,
    '<g font-size="19" font-weight="600" fill="#203a53"><text x="58" y="220">Pier</text>
    <text x="177" y="265">Market</text><text x="325" y="179">Garden</text>
    <text x="428" y="54">Lookout</text></g></svg>'))
}

ui <- page_navbar(
  title = "Trail guide", id = "view", fillable = FALSE,
  nav_panel("Route", icon = icon("map"),
    layout_columns(col_widths = c(8, 4),
      uiOutput("map"),
      card(card_header("Harbor walk"),
           selectInput("stop", "Stop", stops$Stop, selectize = FALSE, width = "100%"),
           h3(textOutput("distance", inline = TRUE)), textOutput("note"),
           actionButton("next_stop", "Next stop", class = "btn-primary"),
           tags$small("Illustrative map"))
    )
  ),
  nav_panel("Itinerary", icon = icon("list"),
    card(card_header("Walking directions"), tableOutput("path")))
)

server <- function(input, output, session) {
  index <- reactive(match(input$stop, stops$Stop))
  output$map <- renderUI(map(index()))
  output$distance <- renderText(sprintf("%.1f km to go", max(stops$km) - stops$km[index()]))
  output$note <- renderText(stops$Note[index()])
  observeEvent(input$next_stop, {
    i <- index() %% nrow(stops) + 1
    updateSelectInput(session, "stop", selected = stops$Stop[i])
  })
  output$path <- renderTable(stops[c("Stop", "km", "Note")], digits = 1)
}

shinyglass::glass_app(ui, server)
