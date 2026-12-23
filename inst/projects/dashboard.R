library(shiny)
library(bslib)
library(shinyglass)

# Illustrative daily totals in kWh, Monday through Sunday.
solar <- c(12, 18, 24, 26, 21, 14, 18)
usage <- c(23, 22, 24, 29, 28, 21, 23)
net <- usage - solar

ui <- page_fluid(
  lang = "en", title = "Home energy",
  tags$head(tags$style(HTML("
    main { max-width: 66rem; margin: auto; padding-block: 1rem; }
    .sg-layout-item .sg-sparkline { width: 100%; }
    [data-sg-key=Solar] .sg-sparkline { color: #bc5800; }
    [data-glass-preset=dark] [data-sg-key=Solar] .sg-sparkline { color: #ffad40; }
    .sg-sparkline polyline { vector-effect: non-scaling-stroke; stroke-width: 3; }
    .sg-layout-item small { font-variant-numeric: tabular-nums; }
  "))),
  tags$main(
    h1("Home energy"),
    tags$p("One sample week, Monday to Sunday"),
    glass_dashboard(
      Solar = card(
        card_header(glass_icon("sun"), "Solar production"),
        glass_metric("Generated", sum(solar), "kWh"),
        glass_sparkline(solar, label = "Daily generation in kWh", area = TRUE),
        tags$small("Peak on Thursday at 26 kWh")
      ),
      Usage = card(
        card_header(glass_icon("pulse"), "Household use"),
        glass_metric("Consumed", sum(usage), "kWh"),
        glass_sparkline(usage, label = "Daily consumption in kWh", area = TRUE),
        tags$small("Peak on Thursday at 29 kWh")
      ),
      Estimate = card(
        card_header(glass_icon("chart"), "Energy cost"),
        uiOutput("cost"),
        tags$p("This simple estimate credits solar output at the purchase rate.")
      ),
      Rate = card(
        card_header(glass_icon("edit"), "Scenario"),
        numericInput("rate", "Price per kWh in cents", 20, min = 0, max = 200, width = "100%"),
        glass_shortcut(actionButton("clear", "Reset price"), "Mod+Enter")
      ),
      id = "energy", persist = TRUE
    )
  )
)

server <- function(input, output, session) {
  observeEvent(input$clear, updateNumericInput(session, "rate", value = 20))
  output$cost <- renderUI({
    validate(need(is.finite(input$rate) && input$rate >= 0 && input$rate <= 200,
                  "Choose a price from 0 to 200 cents."))
    glass_metric_group(
      glass_metric("Net grid use", sum(net), "kWh"),
      glass_metric("After solar", sprintf("$%.2f", sum(net) * input$rate / 100))
    )
  })
}

glass_app(ui, server)
