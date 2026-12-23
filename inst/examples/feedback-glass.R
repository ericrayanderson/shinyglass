# install.packages(c("shinyFeedback", "shinybusy", "shinycssloaders"))
library(shiny)
library(bslib)

ui <- page_sidebar(
  title = "Sampling plan",
  shinyFeedback::useShinyFeedback(toastr = FALSE),
  sidebar = sidebar(
    htmltools::tagQuery(textInput("size", "Sample size", "40"))$
      find("input")$addAttrs(`aria-describedby` = "size-hint")$allTags(),
    p(id = "size-hint", "Choose a whole number from 1 to 100."),
    actionButton("preview", "Review plan", class = "btn-primary")
  ),
  card(
    card_header(textOutput("summary")),
    textOutput("estimate"),
    shinycssloaders::withSpinner(plotOutput("distribution"))
  )
)

server <- function(input, output, session) {
  valid <- reactive(isTRUE(grepl("^([1-9][0-9]?|100)$", input$size)))
  observeEvent(input$size, shinyFeedback::feedbackDanger(
    "size", !valid(), "Enter a whole number between 1 and 100.", icon = icon("circle-exclamation")
  ))
  output$summary <- renderText({
    if (valid()) paste(input$size, "observations") else "Check sample size"
  })
  output$distribution <- renderPlot({
    req(valid())
    hist(faithful$waiting[seq_len(as.integer(input$size))], border = "white",
         col = "#007AFF", xlab = "Wait (minutes)", ylab = "Count", main = "")
  })
  # Simulate a slow lookup without blocking other sessions. Real applications
  # can use the same callbacks when an asynchronous result arrives.
  estimate <- reactiveVal("")
  output$estimate <- renderText(estimate())
  cancel <- function() NULL
  session$onSessionEnded(function() cancel())
  observeEvent(input$size, estimate(""))
  observeEvent(input$preview, {
    req(valid())
    shinybusy::show_modal_spinner(
      text = tagList(p("Preparing sample"), actionButton("cancel", "Cancel")),
      color = "#007AFF"
    )
    sample <- faithful$waiting[seq_len(as.integer(input$size))]
    cancel <<- later::later(function() {
      estimate(sprintf("Mean wait %.1f minutes", mean(sample)))
      shinybusy::remove_modal_spinner(session = session)
    }, delay = 2)
  })
  observeEvent(input$cancel, {
    cancel()
    shinybusy::remove_modal_spinner()
  })
}

shinyglass::glass_app(ui, server)
