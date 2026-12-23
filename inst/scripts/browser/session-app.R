# A normal application with URL or server bookmarking, namespaced inputs,
# dynamic controls and app-specific CSS. Only the launcher uses shinyglass.
pkgload::load_all("../../..", quiet = TRUE)
library(shiny)
args <- commandArgs(trailingOnly = TRUE)
type <- match.arg(args[[1]], c("url", "server"))
port <- if (length(args) > 1) as.integer(args[2]) else if (type == "url") 3974L else 3975L
plain <- "plain" %in% args

# Keep test state entirely outside the checkout.
setwd(tempdir())

survey_ui <- function(id) {
  ns <- NS(id)
  tagList(
    textInput(ns("title"), "Stadt", "Zürich"),
    textAreaInput(ns("note"), "Notiz", "Wasserstand"),
    selectInput(ns("region"), "Région", c("Côte", "Montagne")),
    selectizeInput(ns("flags"), "Repères", c("A", "B", "C"), multiple = TRUE, selected = "A"),
    sliderInput(ns("bounds"), "Intervall", 0, 100, c(20, 80)),
    numericInput(ns("visits"), "Besuche", 3, min = 1, max = 100),
    checkboxInput(ns("valid"), "Geprüft", TRUE),
    checkboxGroupInput(ns("samples"), "取样", c("A", "B", "C"), selected = "A", inline = TRUE),
    radioButtons(ns("kind"), "Ansicht", c("Tag", "Monat"), inline = TRUE)
  )
}

survey_server <- function(id) {
  moduleServer(id, function(input, output, session) {
    reactive(list(title = input$title, note = input$note, region = input$region,
                  flags = input$flags, bounds = input$bounds, visits = input$visits,
                  valid = input$valid, samples = input$samples, kind = input$kind))
  })
}

ui <- function(request) {
  fluidPage(
    lang = "de", title = "Messstation", theme = if (plain) bslib::bs_theme(),
    tags$head(tags$style(HTML("
      .partner { --brand: #914226; padding: 8px; }
      .partner .partner-mark { background: var(--brand); color: #fff; padding: .7rem 1rem; }
      .partner .card { border-inline-start: 5px solid var(--brand); }
    "))),
    titlePanel("Messstation"),
    sidebarLayout(
      sidebarPanel(survey_ui("station")),
      mainPanel(
        tags$h2(textOutput("summary")),
        tags$div(id = "arabic", lang = "ar", dir = "rtl",
          textInput("source", "اسم المحطة", "الإسكندرية"),
          checkboxInput("enabled", "تحديث تلقائي", TRUE),
          radioButtons("unit", "الوحدة", c("متر", "قدم"), inline = TRUE)
        ),
        dateInput("day", "Jour", value = "2025-03-10", language = "fr"),
        dateRangeInput("period", "Zeitraum", start = "2025-02-01", end = "2025-03-01"),
        passwordInput("pin", "Testcode"),
        fileInput("attachment", "Anhang"),
        textOutput("filename"),
        bookmarkButton("Lesezeichen"),
        uiOutput("restore"),
        actionButton("change", "Aktualisieren"),
        actionButton("details", "Details"),
        actionLink("clear", "Zurücksetzen"),
        uiOutput("dynamic"),
        tags$div(class = "partner", tags$div(class = "card",
          tags$span(class = "partner-mark", "Données vérifiées"))),
        tableOutput("observations"),
        tags$details(tags$summary("Maschinenlesbare Daten"), verbatimTextOutput("snapshot"))
      )
    )
  )
}
server <- function(input, output, session) {
  survey <- survey_server("station")
  url <- reactiveVal()
  setBookmarkExclude(c("pin", "attachment", "dynamic_note", "dynamic_range", "change"))
  onBookmarked(function(value) url(value))
  output$restore <- renderUI({
    tags$a(id = "saved", href = req(url()), "Öffnen")
  })
  output$summary <- renderText(paste(survey()$title, survey()$region, survey()$visits))
  output$filename <- renderText(req(input$attachment)$name)
  output$observations <- renderTable(head(pressure))
  output$snapshot <- renderText({
    jsonlite::toJSON(c(survey(), list(source = input$source, enabled = input$enabled,
      unit = input$unit, day = input$day, period = input$period)), auto_unbox = TRUE)
  })
  outputOptions(output, "snapshot", suspendWhenHidden = FALSE)
  output$dynamic <- renderUI({
    req(input$change)
    bslib::card(bslib::card_header(paste("Vorschau", input$change)),
      sliderInput("dynamic_range", "Grenzen", 0, 100, c(20, 70)),
      textInput("dynamic_note", "Notiz", paste("Messung", input$change)),
      selectInput("dynamic_type", "Typ", c("Regen", "Schnee")))
  })
  observeEvent(input$details, showModal(modalDialog(
    title = "Messwert", textInput("inside", "Quelle", input$source),
    footer = modalButton("Schließen")
  )))
  observeEvent(input$clear, updateTextInput(session, "station-title", value = "Zürich"))
}

launch <- if (plain) shinyApp else shinyglass::glass_app
app <- launch(ui, server, enableBookmarking = type)
runApp(app, host = "127.0.0.1", port = port, launch.browser = FALSE)
