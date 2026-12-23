library(shiny)
library(bslib)

tickets <- data.frame(
  ID = c("SR-1024", "SR-1025", "SR-1026"),
  Request = c("Replace worn headsets", "Book a training room", "Renew analytics license"),
  Team = c("Support", "Learning", "Finance"),
  Amount = c(480, 350, 920)
)

ui <- page_navbar(
  title = "Service desk", id = "view", fillable = FALSE,
  nav_panel("Review", icon = icon("inbox"),
    h2(textOutput("waiting", inline = TRUE)),
    layout_columns(col_widths = c(6, 6),
      card(card_header("Purchase request"),
           selectInput("ticket", "Reference", tickets$ID, selectize = FALSE),
           uiOutput("request")),
      card(card_header("Decision"),
           radioButtons("decision", "Recommendation", c("Approve", "Return"), inline = TRUE),
           textAreaInput("comment", "Note to requester", width = "100%"),
           actionButton("submit", "Record decision", class = "btn-primary"),
           div(role = "status", textOutput("status")))
    ),
    p("Training queue. No messages are sent and no purchases are made.")
  ),
  nav_panel("History", icon = icon("clock"),
    card(card_header("Session decisions"), uiOutput("events")))
)

server <- function(input, output, session) {
  journal <- reactiveVal(list())
  status <- reactiveVal("Add a note to return a request.")
  output$status <- renderText(status())
  output$waiting <- renderText(paste(nrow(tickets) - length(journal()), "awaiting review"))
  output$request <- renderUI({
    i <- match(input$ticket, tickets$ID)
    req(!is.na(i))
    done <- input$ticket %in% names(journal())
    tagList(h3(tickets$Request[i]), p(tickets$Team[i]), h4(paste0("$", tickets$Amount[i])),
            strong(if (done) "Reviewed" else "Pending"))
  })
  observeEvent(input$ticket, {
    updateTextAreaInput(session, "comment", value = "")
    status("Add a note to return a request.")
  })
  observeEvent(input$submit, {
    ref <- input$ticket
    req(ref %in% tickets$ID, input$decision %in% c("Approve", "Return"))
    note <- trimws(input$comment)
    if (ref %in% names(journal())) return(status("Already reviewed."))
    if (input$decision == "Return" && !nzchar(note)) return(status("Please add a note."))
    entry <- paste(ref, input$decision, note)
    entries <- journal()
    entries[[ref]] <- entry
    journal(entries)
    status(paste(ref, "recorded."))
  })
  output$events <- renderUI({
    if (!length(journal())) return(p("No decisions yet."))
    tags$ol(lapply(unname(journal()), tags$li))
  })
}

shinyglass::glass_app(ui, server)
