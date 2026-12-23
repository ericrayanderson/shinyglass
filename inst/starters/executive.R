library(shiny)
library(bslib)

# Quarterly revenue and operating cost in thousands of dollars.
sales <- rbind(North = c(354, 410, 459, 521), South = c(262, 288, 357, 370))
cost <- rbind(North = c(290, 302, 326, 369), South = c(196, 215, 228, 250))
dollars <- function(x) paste0("$", format(x, big.mark = ",", trim = TRUE), "k")

ui <- page_navbar(
  title = "Business review", id = "view", fillable = FALSE,
  nav_panel("Overview", icon = icon("chart-line"),
    radioButtons("region", "Region", c("All", "North", "South"), inline = TRUE),
    layout_columns(
      value_box("Annual revenue", textOutput("revenue"), showcase = icon("chart-column")),
      value_box("Operating profit", textOutput("profit")),
      value_box("Operating margin", textOutput("margin"))
    ),
    card(card_header("Quarterly performance"),
         uiOutput("columns"), p("Illustrative revenue and operating cost in USD."))
  ),
  nav_panel("Ledger", icon = icon("table"),
    card(card_header("Selected region"), tableOutput("ledger")))
)

server <- function(input, output, session) {
  totals <- reactive({
    rows <- input$region == "All" | rownames(sales) == input$region
    data.frame(Quarter = paste0("Q", 1:4),
               Revenue = colSums(sales[rows, , drop = FALSE]),
               Cost = colSums(cost[rows, , drop = FALSE]))
  })
  revenue <- reactive(sum(totals()$Revenue))
  profit <- reactive(revenue() - sum(totals()$Cost))
  output$revenue <- renderText(dollars(revenue()))
  output$profit <- renderText(dollars(profit()))
  output$margin <- renderText(sprintf("%.1f%%", 100 * profit() / revenue()))
  output$columns <- renderUI({
    data <- totals()
    peak <- max(data$Revenue)
    div(style = "display:flex;gap:4%;justify-content:space-evenly;align-items:flex-end",
      lapply(1:4, function(i) {
        div(style = "text-align:center;flex:1",
          strong(dollars(data$Revenue[i])),
          div(style = sprintf("margin:.5rem auto;max-width:7rem;height:%dpx;border-radius:10px;background:#2885ec",
                              round(180 * data$Revenue[i] / peak))),
          data$Quarter[i], div(tags$small("Cost ", dollars(data$Cost[i]))))
      }))
  })
  output$ledger <- renderTable({
    x <- totals()
    data.frame(Quarter = x$Quarter, Revenue = dollars(x$Revenue), Cost = dollars(x$Cost),
               Profit = dollars(x$Revenue - x$Cost))
  })
}

shinyglass::glass_app(ui, server)
