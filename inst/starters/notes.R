library(shiny)
library(bslib)

# Session-only notes. Titles are the keys so renaming a note saves a copy.
initial <- list(
  "Garden" = "Move the basil to the sunny window.",
  "Books" = "Pick up the library holds on Thursday.",
  "Sketches" = "Draw the view from the footbridge."
)
ui <- page_navbar(
  title = "Notes", id = "view", fillable = FALSE,
  nav_panel("Write", icon = icon("pen"),
    layout_columns(col_widths = c(4, 8),
      card(card_header("Notebook"),
           textInput("search", "Find text", placeholder = "Search all notes"),
           selectInput("note", "Matching notes", names(initial), selectize = FALSE),
           actionButton("open", "Open selected note"),
           actionButton("new_note", "New note")),
      card(card_header("Editor"),
           textInput("title", "Title", "Garden", width = "100%"),
           textAreaInput("body", "Note", initial[[1]], width = "100%", rows = 6),
           actionButton("save", "Save note", class = "btn-primary"),
           div(role = "status", textOutput("message")))
    ),
    p("Save before opening another note. A new title creates a copy. Notes last for this session.")
  ),
  nav_panel("All notes", icon = icon("book"), uiOutput("notebook"))
)

server <- function(input, output, session) {
  notes <- reactiveVal(initial)
  message <- reactiveVal("3 notes")
  observe({
    book <- notes()
    text <- paste(names(book), unlist(book))
    found <- names(book)[grepl(tolower(input$search), tolower(text), fixed = TRUE)]
    updateSelectInput(session, "note", choices = found)
  })
  edit <- function(title, body) {
    updateTextInput(session, "title", value = title)
    updateTextAreaInput(session, "body", value = body)
    message(if (nzchar(title)) paste("Opened", title) else "New note")
  }
  observeEvent(input$open, {
    req(input$note %in% names(notes()))
    edit(input$note, notes()[[input$note]])
  })
  observeEvent(input$new_note, edit("", ""))
  observeEvent(input$save, {
    title <- trimws(input$title)
    if (!nzchar(title) || !nzchar(trimws(input$body))) return(message("Add a title and note."))
    book <- notes()
    book[[title]] <- input$body
    notes(book)
    message(sprintf("Saved %s (%d notes)", title, length(book)))
  })
  output$message <- renderText(message())
  output$notebook <- renderUI({
    cards <- lapply(names(notes()), function(title) {
      card(card_header(title), p(style = "white-space:pre-wrap;overflow-wrap:anywhere", notes()[[title]]))
    })
    do.call(layout_column_wrap, c(list(width = "17rem"), cards))
  })
}

shinyglass::glass_app(ui, server)
