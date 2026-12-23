library(shiny)
library(bslib)

# Local sample forecasts keep the demo usable without a weather service.
forecast <- list(
  Bergen = list(now = 11, sky = "#12558a", outlook = "Broken cloud", wind = 19),
  Lisbon = list(now = 23, sky = "#803951", outlook = "Sunny", wind = 12),
  Kyoto = list(now = 18, sky = "#305951", outlook = "Hazy", wind = 7)
)
mountains <- HTML('
<svg viewBox="0 0 540 210" preserveAspectRatio="none" aria-hidden="true"
     style="position:absolute;bottom:0;left:0;width:100%;height:70%">
  <path fill="#6b8d9e" d="M0 110L120 135 246 87 340 110 480 62 540 94V210H0Z"/>
  <path fill="#3c637f" d="M0 120L92 158 230 140 299 150 425 99 540 123V210H0Z"/>
  <path fill="#193e55" d="M0 151L112 184 206 159 300 189 406 137 540 160V210H0Z"/>
  <path fill="#0d2d48" d="M0 187L140 172 220 198 320 174 406 196 540 142V210H0Z"/>
</svg>')

ui <- page_navbar(
  title = "Forecast", id = "view", fillable = FALSE,
  nav_panel("Today", icon = icon("cloud-sun"),
    layout_columns(col_widths = c(7, 5),
      uiOutput("sky"),
      card(card_header("Location"),
           radioButtons("city", "City", names(forecast), inline = TRUE),
           radioButtons("unit", "Temperature", c("Celsius", "Fahrenheit"), inline = TRUE),
           textOutput("wind"), tags$small("Illustrative observations"))
    ),
    card(card_header("Hourly outlook"), uiOutput("hours"))
  ),
  nav_panel("Week", icon = icon("calendar-days"),
    card(card_header(textOutput("title")), tableOutput("week")))
)

server <- function(input, output, session) {
  place <- reactive(forecast[[input$city]])
  temperature <- function(x) {
    f <- input$unit == "Fahrenheit"
    paste0(round(if (f) 32 + 1.8 * x else x), "\u00b0", if (f) "F" else "C")
  }
  output$sky <- renderUI({
    x <- place()
    div(style = paste0("position:relative;overflow:hidden;border-radius:1.5rem;",
                       "min-height:19rem;height:100%;padding:1.55rem;color:white;",
                       "background:radial-gradient(circle 2.5rem at 80% 55%,#fff0c6 98%,transparent),linear-gradient(", x$sky, ",#9cbbcb)"),
        mountains,
        div(style = "position:relative;text-shadow:0 1px 5px #16243288",
            strong(input$city, style = "font-size:1.5rem"),
            div(temperature(x$now), style = "font-size:4rem;font-weight:350;line-height:1.2"),
            strong(x$outlook)))
  })
  output$wind <- renderText(paste("Wind", place()$wind, "km/h"))
  output$hours <- renderUI({
    values <- temperature(place()$now + c(0, 1, 3, 2, -1))
    div(style = "display:flex;justify-content:space-around;text-align:center;flex-wrap:wrap",
        lapply(1:5, function(i) {
          div(style = "padding:.35rem", tags$small(c("Now", "11am", "1pm", "3pm", "5pm")[i]),
              div(strong(values[i], style = "font-size:1.15rem")))
        }))
  })
  output$title <- renderText(paste(input$city, "this week"))
  output$week <- renderTable({
    high <- place()$now + c(3, 4, 2, 1, 3, 6, 4)
    data.frame(Day = c("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"),
               Low = temperature(high - 8), High = temperature(high))
  })
}

shinyglass::glass_app(ui, server)
