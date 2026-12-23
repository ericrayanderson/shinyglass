library(shiny)
library(bslib)

# Fictional trip distances and travel times. Fit a line for each mode.
trips <- data.frame(
  km = 1:10,
  Bike = c(5, 9, 10, 15, 18, 24, 25, 29, 33, 37),
  Bus = c(12, 13, 16, 19, 25, 24, 27, 28, 35, 37)
)
ui <- page_navbar(
  title = "Trip model", id = "view", fillable = FALSE,
  nav_panel("Predict", icon = icon("chart-line"),
    layout_columns(col_widths = c(4, 8),
      card(card_header("Travel time"),
           radioButtons("mode", "Transport", c("Bike", "Bus"), inline = TRUE),
           numericInput("distance", "Distance (km)", 5, min = 1, max = 10, step = .5),
           h2(textOutput("estimate", inline = TRUE)), textOutput("score")),
      card(card_header("Linear fit"), uiOutput("plot"),
           p("Dots are sample trips. The ring marks the prediction."))
    )
  ),
  nav_panel("Fit", icon = icon("table"),
    card(card_header("Least squares"), textOutput("equation"), tableOutput("observations")))
)

server <- function(input, output, session) {
  data <- reactive(data.frame(km = trips$km, minutes = trips[[input$mode]]))
  model <- reactive(lm(minutes ~ km, data()))
  prediction <- reactive({
    x <- input$distance
    validate(need(is.finite(x) && x >= 1 && x <= 10, "Choose 1 to 10 km."))
    unname(predict(model(), newdata = data.frame(km = x)))
  })
  output$estimate <- renderText(sprintf("%.1f min", prediction()))
  output$score <- renderText(sprintf("R squared %.3f", summary(model())$r.squared))
  output$equation <- renderText(sprintf("Minutes = %.2f + %.2f x km", coef(model())[1], coef(model())[2]))
  output$observations <- renderTable(data.frame(data(), residual = residuals(model())), digits = 2)
  output$plot <- renderUI({
    # The SVG coordinates use the same fixed scales for both fits.
    px <- function(x) 54 + (x - 1) * 49
    py <- function(y) 284 - 6.5 * y
    dots <- sprintf('<circle cx="%g" cy="%g" r="5"/>', px(data()$km), py(data()$minutes))
    fit <- py(fitted(model())[c(1, 10)])
    HTML(sprintf('<svg viewBox="0 0 540 330" role="img" aria-label="Trip duration and fitted line" style="width:100%%">
      <g stroke="currentColor" opacity=".18"><path d="M54 24H495 M54 154H495 M54 284H495"/></g>
      <g fill="currentColor" font-size="18">
        <text x="12" y="30">40</text><text x="12" y="160">20</text><text x="12" y="290">0</text>
        <text x="48" y="319">1 km</text><text x="495" y="319" text-anchor="end">10 km</text>%s
      </g>
      <path stroke="#1584ec" stroke-width="4" d="M54 %g L495 %g"/>
      <circle fill="white" stroke="#1668c5" stroke-width="5" cx="%g" cy="%g" r="10"/>
      </svg>', paste(dots, collapse = ""), fit[1], fit[2], px(input$distance), py(prediction())))
  })
}

shinyglass::glass_app(ui, server)
