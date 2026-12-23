library(shiny)
library(bslib)

# Sample orders for one month. Each row shows a product and channel.
orders <- data.frame(
  Item = rep(c("Notebook", "Pen", "Planner"), 2),
  Channel = rep(c("Online", "Store"), each = 3),
  Units = c(84, 126, 62, 34, 113, 48),
  Price = rep(c(15, 8, 24), 2)
)
money <- function(x) paste0("$", formatC(x, format = "f", digits = 2, big.mark = ","))

ui <- page_navbar(
  title = "Sales", id = "view", fillable = FALSE,
  nav_panel("Analysis", icon = icon("chart-column"),
    layout_sidebar(
      sidebar = sidebar(
        radioButtons("channel", "Channel", c("All", "Online", "Store"), inline = TRUE),
        sliderInput("discount", "Scenario discount", 0, 40, 0, step = 5, post = "%", ticks = FALSE),
        actionButton("clear", "Clear scenario")
      ),
      layout_columns(
        value_box("Net revenue", textOutput("net")),
        value_box("Units", textOutput("units")),
        value_box("Discount", textOutput("savings"))
      ),
      card(card_header("Revenue by product"), uiOutput("products"))
    )
  ),
  nav_panel("Orders", icon = icon("receipt"),
    card(card_header("Selected orders"), tableOutput("selected"),
         downloadButton("csv", "Export CSV")))
)

server <- function(input, output, session) {
  selection <- reactive({
    x <- orders[input$channel == "All" | orders$Channel == input$channel, ]
    x$Net <- x$Units * x$Price * (1 - input$discount / 100)
    x
  })
  output$net <- renderText(money(sum(selection()$Net)))
  output$units <- renderText(sum(selection()$Units))
  output$savings <- renderText(money(sum(selection()$Units * selection()$Price - selection()$Net)))
  output$selected <- renderTable(selection(), digits = 2)
  output$products <- renderUI({
    totals <- sort(tapply(selection()$Net, selection()$Item, sum), decreasing = TRUE)
    lapply(names(totals), function(name) {
      div(style = "margin:.85rem 0",
          div(style = "display:flex;justify-content:space-between",
              strong(name), span(money(totals[name]))),
          div(style = sprintf("background:#1980ed;height:12px;border-radius:10px;margin-top:6px;width:%d%%",
                              round(100 * totals[name] / max(totals)))))
    })
  })
  observeEvent(input$clear, {
    updateRadioButtons(session, "channel", selected = "All")
    updateSliderInput(session, "discount", value = 0)
  })
  output$csv <- downloadHandler("orders.csv", function(file) {
    write.csv(selection(), file, row.names = FALSE)
  })
}

shinyglass::glass_app(ui, server)
