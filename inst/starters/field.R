library(shiny)
library(bslib)

# Temporary observation log. Coordinates are entered manually.
species <- c("Swallow", "Heron", "Kestrel", "Finch")
ui <- page_navbar(
  title = "Field log", id = "view", fillable = FALSE,
  nav_panel("Record", icon = icon("binoculars"),
    layout_columns(col_widths = c(6, 6),
      card(card_header("Bird observation"),
           textInput("site", "Site code", "Pier-1"),
           selectInput("species", "Species", species, selectize = FALSE),
           numericInput("number", "Count", 1, min = 1, max = 9999, step = 1),
           numericInput("lat", "Latitude", 45.52, min = -90, max = 90, step = .001),
           numericInput("lon", "Longitude", -122.68, min = -180, max = 180, step = .001),
           actionButton("add", "Log observation", class = "btn-primary")),
      card(card_header("This session"), h2(textOutput("count", inline = TRUE)),
           div(role = "status", textOutput("message")), uiOutput("latest"),
           p("Export the log before closing the app. Use sample coordinates for sensitive sites."))
    )
  ),
  nav_panel("Log", icon = icon("list"),
    card(card_header("Recorded observations"), downloadButton("csv", "Save CSV"), tableOutput("records")))
)

server <- function(input, output, session) {
  entries <- reactiveVal(data.frame(Site = character(), Species = character(), Count = integer(),
                                    Latitude = numeric(), Longitude = numeric()))
  note <- reactiveVal("Ready for your first observation.")
  observeEvent(input$add, {
    site <- trimws(input$site)
    # Limit site codes to plain identifiers, even when opened in a spreadsheet.
    if (!grepl("^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$", site)) {
      return(note("Use a short site code starting with a letter or number."))
    }
    req(input$species %in% species)
    n <- input$number
    if (!is.finite(n) || n < 1 || n > 9999 || n != round(n)) {
      return(note("Enter a whole count from 1 to 9999."))
    }
    if (!is.finite(input$lat) || !is.finite(input$lon) ||
        abs(input$lat) > 90 || abs(input$lon) > 180) return(note("Check both coordinates."))
    row <- data.frame(Site = site, Species = input$species, Count = n,
                      Latitude = input$lat, Longitude = input$lon)
    entries(rbind(entries(), row))
    note("Observation saved.")
  })
  output$count <- renderText(paste(sum(entries()$Count), "birds"))
  output$message <- renderText(note())
  output$latest <- renderUI({
    rows <- tail(entries(), 4)
    lapply(rev(seq_len(nrow(rows))), function(i) {
      p(strong(rows$Site[i]), " ", rows$Species[i], " x ", rows$Count[i])
    })
  })
  output$records <- renderTable(entries(), digits = 3)
  output$csv <- downloadHandler("observations.csv", function(file) {
    write.csv(entries(), file, row.names = FALSE)
  })
}

shinyglass::glass_app(ui, server)
