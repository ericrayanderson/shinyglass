library(shiny)
library(bslib)

lanes <- c("Planned", "In progress", "Done")
team <- c("Ari", "Bo", "Cam")
initial <- data.frame(
  Task = c("Proofread labels", "Confirm lighting", "Print map", "Choose artwork"),
  Owner = c("Ari", "Cam", "Bo", "Cam"), Stage = lanes[c(1, 2, 2, 3)]
)
ui <- page_navbar(
  title = "Exhibition", id = "view", fillable = FALSE,
  nav_panel("Board", icon = icon("list-check"),
    h2(textOutput("progress", inline = TRUE)), uiOutput("board"),
    card(card_header("Update a task"),
         layout_columns(
           selectInput("task", "Task", initial$Task, selectize = FALSE),
           selectInput("owner", "Assign to", team, selectize = FALSE),
           selectInput("stage", "Move to", lanes, selectize = FALSE)
         ),
         actionButton("apply", "Update board", class = "btn-primary"),
         div(role = "status", textOutput("message")))
  ),
  nav_panel("Add task", icon = icon("plus"),
    card(card_header("New task"), textInput("title", "Task name"),
         selectInput("assignee", "Owner", team, selectize = FALSE),
         actionButton("create", "Add to plan", class = "btn-primary"),
         div(role = "status", textOutput("created"))))
)

server <- function(input, output, session) {
  plan <- reactiveVal(initial)
  message <- reactiveVal("Changes last for this session.")
  created <- reactiveVal("")
  output$message <- renderText(message())
  output$created <- renderText(created())
  output$progress <- renderText(sprintf("%d of %d complete", sum(plan()$Stage == "Done"), nrow(plan())))
  output$board <- renderUI({
    x <- plan()
    cards <- lapply(lanes, function(stage) {
      ids <- which(x$Stage == stage)
      tasks <- lapply(ids, function(i) p(strong(x$Task[i]), br(), x$Owner[i]))
      card(card_header(paste(stage, length(ids))), if (length(ids)) tasks else p("No tasks"))
    })
    do.call(layout_columns, cards)
  })
  observeEvent(input$task, {
    i <- match(input$task, plan()$Task)
    updateSelectInput(session, "owner", selected = plan()$Owner[i])
    updateSelectInput(session, "stage", selected = plan()$Stage[i])
  })
  observeEvent(input$apply, {
    x <- plan()
    i <- match(input$task, x$Task)
    req(!is.na(i), input$owner %in% team, input$stage %in% lanes)
    x$Owner[i] <- input$owner
    x$Stage[i] <- input$stage
    plan(x)
    message(paste(input$task, "updated."))
  })
  observeEvent(input$create, {
    title <- trimws(input$title)
    req(input$assignee %in% team)
    if (!nzchar(title) || title %in% plan()$Task) return(created("Choose a new task name."))
    plan(rbind(plan(), data.frame(Task = title, Owner = input$assignee, Stage = lanes[1])))
    updateSelectInput(session, "task", choices = plan()$Task, selected = title)
    updateTextInput(session, "title", value = "")
    created(paste("Added", title))
  })
}

shinyglass::glass_app(ui, server)
