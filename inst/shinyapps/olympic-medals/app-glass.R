library(shiny)
library(shinyWidgets)
library(ggplot2)
library(ggthemes)
library(bslib)
library(dplyr)
library(data.table)
library(reactable)
library(tidyr)

local({
  hits <- file.path(getwd(), "phone-preview", "phone-preview.R")
  root <- normalizePath(getwd(), winslash = "/", mustWork = FALSE)
  for (i in seq_len(8L)) {
    hits <- c(
      hits,
      file.path(root, "inst", "examples", "_shared", "phone-preview.R"),
      file.path(root, "_shared", "phone-preview.R")
    )
    parent <- dirname(root)
    if (identical(parent, root)) break
    root <- parent
  }
  installed <- system.file("examples", "_shared", "phone-preview.R", package = "shinyglass")
  if (nzchar(installed)) hits <- c(hits, installed)
  hit <- hits[file.exists(hits)]
  if (!length(hit)) stop("Missing phone preview helper.", call. = FALSE)
  app_env <- parent.env(environment())
  assign(".phone_preview_dir", dirname(normalizePath(hit[[1L]], winslash = "/")), envir = app_env)
  sys.source(hit[[1L]], envir = app_env)
})

source("R/data.R")
source("R/visualisation.R")

glass_preset <- match.arg(
  Sys.getenv("SHINYGLASS_PRESET", "auto"),
  c("light", "dark", "auto")
)
medals_summer <- readRDS(file = "datas/medals_summer.rds")

olympics_page <- fluidPage(
  title = "R-Olympics",
  tags$head(
    tags$link(
      rel = "icon", type = "image/png", sizes = "32x32",
      href = "rings.jpg"
    ),
    tags$style(HTML("
      .olympics-hero {
        position: relative;
        z-index: 1;
      }
      .olympics-hero img {
        max-width: min(200px, 55vw);
        height: auto;
      }
      .olympics-filters {
        position: relative;
        z-index: 4;
        margin-top: 0.85rem;
      }
      .olympics-wrap {
        max-width: 960px;
        margin-left: auto;
        margin-right: auto;
      }
      /* Glass cards overflow:hidden; keep the ggplot image inside the card. */
      .olympics-plot,
      .olympics-plot .shiny-plot-output {
        max-width: 100%;
        overflow: hidden;
      }
      .olympics-plot img {
        max-width: 100% !important;
        height: auto !important;
      }
      .olympics-wrap .table-responsive,
      .olympics-wrap .Reactable {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        max-width: 100%;
      }
      .olympics-wrap .rt-table {
        min-width: 28rem;
      }
      @media (max-width: 575.98px) {
        .olympics-filters .col-filter { margin-bottom: 0.75rem; }
        .olympics-settings-btn { width: 100% !important; }
        .olympics-wrap .Reactable { font-size: 0.82rem; }
      }
      @media (max-width: 480px) {
        .olympics-hero h2, .olympics-hero .h3 { font-size: 1.15rem; }
        .olympics-filters { margin-top: 0.5rem; }
        .olympics-wrap .card { margin-left: 0; margin-right: 0; }
      }
    "))
  ),
  # Full width on phones; centered readable column on larger screens
  div(
    class = "container-fluid px-2 px-sm-3 mt-3 mb-4 olympics-wrap",
    card(
      tags$div(
        class = "text-center olympics-hero",
        tags$img(
          src = "rings.jpg",
          alt = "Olympic rings",
          width = 200,
          height = 100
        ),
        tags$h2("An overview of olympic medals", class = "h3 mt-2")
      ),
      fluidRow(
        class = "olympics-filters g-2 align-items-end",
        column(
          width = 12,
          class = "col-md-5 col-filter",
          virtualSelectInput(
            inputId = "discipline",
            label = "Select discipline:",
            choices = unique(medals_summer$discipline_title),
            multiple = TRUE,
            selected = NULL,
            width = "100%",
            # Explicit: package JS already defaults these for any glass app.
            position = "bottom",
            dropboxWrapper = "body",
            zIndex = 1080
          )
        ),
        column(
          width = 12,
          class = "col-md-5 col-filter",
          virtualSelectInput(
            inputId = "summer_og",
            label = "Select game edition:",
            choices = unique(medals_summer$slug_game),
            multiple = TRUE,
            selected = NULL,
            width = "100%",
            position = "bottom",
            dropboxWrapper = "body",
            zIndex = 1080
          )
        ),
        column(
          width = 12,
          class = "col-md-2 col-filter",
          tags$div(
            class = "shiny-input-container",
            tags$label(class = "control-label d-none d-md-block", "Settings"),
            dropMenu(
              actionButton(
                inputId = "btn",
                label = "Settings",
                class = "btn-outline-primary olympics-settings-btn",
                icon = icon("medal"),
                width = "100%"
              ),
              checkboxGroupButtons(
                inputId = "medal_type",
                label = "Select medal type:",
                choiceValues = unique(medals_summer$medal_type),
                direction = "vertical",
                choiceNames = list(
                  tags$span(icon("medal"), "GOLD", style = "color: #9F8F5E;"),
                  tags$span(icon("medal"), "SILVER", style = "color: #969696"),
                  tags$span(icon("medal"), "BRONZE", style = "color: #996B4F")
                ),
                selected = unique(medals_summer$medal_type),
                width = "100%",
                status = "outline-primary"
              ),
              numericInput(
                inputId = "top",
                label = "Number of countries displayed:",
                value = 10,
                min = 1,
                max = length(unique(medals_summer$country_name)),
                width = "100%"
              ),
              placement = "bottom-start",
              theme = "light",
              padding = "0px"
            )
          )
        )
      ),
      div(
        class = "olympics-plot",
        uiOutput("plot_box")
      ),
      tags$br(),
      div(class = "table-responsive", reactableOutput("table")),
      tags$br(),
      card(
        card_header("Data: Source & Download"),
        card_body(
          tags$div(
            icon("save"),
            downloadLink(
              outputId = "downloadData",
              label = "Download Data"
            )
          ),
          tags$a(
            icon("link"),
            "Olympic games medals dataset (Kaggle)",
            href = "https://www.kaggle.com/datasets/piterfm/olympic-games-medals-19862018",
            target = "_blank",
            rel = "noopener noreferrer"
          )
        )
      )
    )
  )
)

server <- function(input, output, session) {
  data_in_pre <- reactive({
    filter_discipline(
      data = medals_summer,
      discipline_v = input$discipline
    ) %>%
      filter_slug_game(slug_game_v = input$summer_og) %>%
      filter_medal_type(medal_type_v = input$medal_type) %>%
      medal_calc()
  })
  country_count <- reactive({
    n <- input$top
    if (length(n) != 1 || !is.finite(n)) n <- 10L
    as.integer(max(1L, min(n, length(unique(medals_summer$country_name)))))
  })
  data_in <- reactive({
    filter_top(data_in_pre(), top_n = country_count())
  })
  data_in_pivot <- reactive({
    data_in_pre() %>%
      pivot_wider(names_from = medal_type, values_from = n_medal) %>%
      select(1:2, any_of(c("GOLD", "SILVER", "BRONZE")))
  })
  output$table <- renderReactable({
    table_medal(data_in_pivot())
  })
  # Reserve the plot size before the PNG loads. This also keeps the table
  # below the plot stationary when the plot redraws on a theme change.
  output$plot_box <- renderUI({
    height <- min(50 + 30 * country_count(), 900)
    plotOutput("graph", width = "100%", height = paste0(height, "px"))
  })
  output$graph <- renderPlot({
    visualisation_medal(x = data_in(), input = input)
  }, res = 96, bg = "transparent", alt = "Medals by country for the selected filters")
  output$downloadData <- downloadHandler(
    filename = function() {
      "data-olympic.csv"
    },
    content = function(file) {
      write.csv(data_in(), file)
    }
  )
}

ui <- function(request) {
  phone_preview(olympics_page, app = "olympics", request = request)
}

shinyglass::glass_app(ui, server, preset = glass_preset)
