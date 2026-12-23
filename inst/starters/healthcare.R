library(shiny)
library(bslib)

# Simulated bed counts only. No patient information is collected.
capacity <- c(Cedar = 24L, Laurel = 18L, Pine = 12L)
initial <- c(Cedar = 20L, Laurel = 16L, Pine = 12L)

ui <- page_navbar(
  title = "Bed planning", id = "view", fillable = FALSE,
  nav_panel("Capacity", icon = icon("hospital"),
    layout_columns(col_widths = c(7, 5),
      card(card_header("Available beds"), h2(textOutput("free", inline = TRUE)),
           uiOutput("wards")),
      card(card_header("Simulate flow"),
           selectInput("unit", "Ward", names(capacity), selectize = FALSE),
           actionButton("admit", "Admit one", class = "btn-primary"),
           actionButton("leave", "Discharge one"),
           div(role = "status", textOutput("message")),
           actionLink("reset", "Restore sample counts"))
    ),
    p("Planning exercise with fictional counts. Changes last for this session.")
  ),
  nav_panel("Activity", icon = icon("list"),
    card(card_header("Most recent first"), uiOutput("log")))
)

server <- function(input, output, session) {
  occupied <- reactiveVal(initial)
  activity <- reactiveVal("Started with 48 occupied beds")
  status <- reactiveVal("Choose a ward to begin.")
  adjust <- function(delta) {
    ward <- input$unit
    req(ward %in% names(capacity))
    beds <- occupied()
    next_count <- beds[ward] + delta
    if (next_count < 0 || next_count > capacity[ward]) {
      status(paste(ward, if (delta > 0) "is full." else "is empty."))
      return()
    }
    beds[ward] <- next_count
    occupied(beds)
    entry <- sprintf("%s %s, %d of %d occupied", ward,
                     if (delta > 0) "admission" else "discharge", next_count, capacity[ward])
    status(entry)
    activity(c(entry, activity()))
  }
  observeEvent(input$admit, adjust(1L))
  observeEvent(input$leave, adjust(-1L))
  observeEvent(input$reset, {
    occupied(initial)
    status("Restored sample counts.")
    activity("Started with 48 occupied beds")
  })
  output$message <- renderText(status())
  output$free <- renderText(sprintf("%d of %d free", sum(capacity - occupied()), sum(capacity)))
  output$wards <- renderUI({
    lapply(names(capacity), function(ward) {
      n <- occupied()[ward]
      cap <- capacity[ward]
      div(style = "margin-bottom:1rem",
          div(strong(ward), span(sprintf(" %d free", cap - n))),
          tags$meter(value = n, max = cap, high = cap - 1, optimum = 0,
                     "aria-label" = paste(ward, "occupied"), style = "width:100%;height:1.4rem"),
          tags$small(sprintf("%d of %d occupied", n, cap)))
    })
  })
  output$log <- renderUI(tags$ol(lapply(activity(), tags$li)))
}

shinyglass::glass_app(ui, server)
