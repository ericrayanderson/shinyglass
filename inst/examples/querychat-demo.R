# Local quick filters use querychat and DuckDB without sending any data.
# Optional chat uses your configured provider. Opt in by setting, for example,
# SHINYGLASS_QUERYCHAT_MODEL=openai/<model> and your provider's API key.
# install.packages(c("querychat", "duckdb", "DT", "shinychat"))
library(shiny)
library(bslib)

model <- Sys.getenv("SHINYGLASS_QUERYCHAT_MODEL")
qc <- querychat::QueryChat$new(
  iris, table_name = "iris", tools = c("filter", "query"),
  client = if (nzchar(model)) model else NULL,
  history = shinychat::history_options(store = "memory", restore_mode = "none", title = NULL),
  greeting = "Which species has the widest petals?",
  data_description = "Measurements in centimeters for three species of iris."
)

ui <- page_sidebar(
  title = "Iris Explorer",
  sidebar = sidebar(
    width = 320,
    selectInput("species", "Species", c("All species", levels(iris$Species))),
    actionButton("reset", "Reset filters"),
    if (nzchar(model)) qc$ui() else
      p(class = "text-muted", "Filters run locally. Set SHINYGLASS_QUERYCHAT_MODEL to enable chat.")
  ),
  layout_column_wrap(
    width = 1 / 3, fill = FALSE,
    value_box("Flowers", textOutput("metric_n")),
    value_box("Species", textOutput("metric_species")),
    value_box("Mean petal width", textOutput("metric_petal"))
  ),
  layout_columns(
    card(card_header(textOutput("table_title")), DT::DTOutput("data_table"), full_screen = TRUE),
    card(card_header("Petal measurements"), plotOutput("species_plot")),
    col_widths = c(7, 5)
  ),
  card(card_header("Current query"), verbatimTextOutput("sql_query"), fill = FALSE)
)

server <- function(input, output, session) {
  result <- qc$server()
  # Fixed statements avoid interpolating text received from the browser.
  queries <- c(
    setosa = "SELECT * FROM iris WHERE Species = 'setosa'",
    versicolor = "SELECT * FROM iris WHERE Species = 'versicolor'",
    virginica = "SELECT * FROM iris WHERE Species = 'virginica'"
  )
  reset <- function() {
    result$sql("")
    result$title(NULL)
  }
  observeEvent(input$species, {
    if (input$species %in% names(queries)) {
      result$sql(queries[[input$species]])
      result$title(input$species)
    } else reset()
  }, ignoreInit = TRUE)
  observeEvent(input$reset, {
    updateSelectInput(session, "species", selected = "All species")
    reset()
  })
  output$metric_n <- renderText(nrow(result$df()))
  output$metric_species <- renderText(length(unique(result$df()$Species)))
  output$metric_petal <- renderText({
    d <- result$df()
    if (nrow(d)) sprintf("%.2f cm", mean(d$Petal.Width)) else "No observations"
  })
  output$table_title <- renderText({
    if (is.null(result$title())) "All species" else result$title()
  })
  output$data_table <- DT::renderDT({
    DT::datatable(result$df(), rownames = FALSE, options = list(pageLength = 7, dom = "tip", scrollX = TRUE))
  })
  output$species_plot <- renderPlot({
    d <- result$df()
    validate(need(nrow(d), "No flowers match these filters."))
    ink <- if (identical(shinyglass::glass_resolved_preset(input), "dark")) "#E6E6EB" else "#29292D"
    par(mar = c(4, 4, 1, 1), col.axis = ink, col.lab = ink, fg = ink, las = 1)
    plot(d$Petal.Length, d$Petal.Width, xlab = "Length (cm)", ylab = "Width (cm)",
         pch = 19, col = "#007AFFA6", bty = "n")
  }, bg = "transparent")
  output$sql_query <- renderText({
    if (isTRUE(nzchar(result$sql(), keepNA = TRUE))) result$sql() else "SELECT * FROM iris"
  })
}

shinyglass::glass_app(ui, server, preset = Sys.getenv("SHINYGLASS_PRESET", "auto"))
