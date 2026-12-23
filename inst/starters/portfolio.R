library(shiny)
library(bslib)

# Illustrative holdings in USD. The scenario changes one position at a time.
funds <- c(Equities = 32000, Bonds = 12000, Cash = 6000)
colors <- c("#2479ed", "#af58d3", "#16a47c")
money <- function(x) paste0("$", format(round(x), big.mark = ",", trim = TRUE))

ui <- page_navbar(
  title = "Portfolio", id = "view", fillable = FALSE,
  nav_panel("Allocation", icon = icon("chart-pie"),
    layout_columns(col_widths = c(7, 5),
      card(card_header("Illustrative balance"),
           h1(textOutput("total", inline = TRUE)), textOutput("change"), uiOutput("mix")),
      card(card_header("Price scenario"),
           radioButtons("asset", "Holding", names(funds), inline = TRUE),
           sliderInput("move", "Change in price", -40, 40, 0, post = "%", step = 1, ticks = FALSE, width = "100%"),
           actionButton("reset", "Reset change"))
    )
  ),
  nav_panel("Positions", icon = icon("list"),
    card(card_header("Holdings in USD"), tableOutput("positions"),
         p("The example assumes no fees, taxes or rebalancing.")))
)

server <- function(input, output, session) {
  scenario <- reactive({
    x <- funds
    x[input$asset] <- x[input$asset] * (1 + input$move / 100)
    x
  })
  observeEvent(input$reset, updateSliderInput(session, "move", value = 0))
  output$total <- renderText(money(sum(scenario())))
  output$change <- renderText(sprintf("%+.1f%% from %s",
    (sum(scenario()) / sum(funds) - 1) * 100, money(sum(funds))))
  output$mix <- renderUI({
    share <- scenario() / sum(scenario())
    tagList(
      div(style = "display:flex;gap:2px;border-radius:2rem;overflow:hidden;margin:1rem 0",
          lapply(1:3, function(i) {
            div(style = sprintf("height:22px;flex:%d;background:%s",
                                round(1000 * share[i]), colors[i]))
          })),
      lapply(1:3, function(i) {
        div(style = "display:flex;justify-content:space-between;padding:.6rem 0",
            span(style = paste0("padding-left:.7rem;border-left:5px solid ", colors[i]),
                 names(funds)[i]), strong(sprintf("%.1f%%", 100 * share[i])))
      })
    )
  })
  output$positions <- renderTable(data.frame(
    Holding = names(funds), Initial = money(funds), Scenario = money(scenario())
  ), rownames = FALSE)
}

shinyglass::glass_app(ui, server)
