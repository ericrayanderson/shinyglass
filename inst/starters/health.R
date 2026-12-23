library(shiny)
library(bslib)

# A sample week. Each ring measures a different activity.
week <- data.frame(
  Day = c("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"),
  Steps = c(6135, 7230, 10240, 4880, 8620, 9250, 6410),
  Minutes = c(18, 22, 42, 16, 32, 27, 22),
  Floors = c(5, 6, 11, 4, 6, 7, 8)
)
colors <- c("#ff3563", "#acf327", "#40ddff")
rings <- function(amounts, goals) {
  paths <- vapply(1:3, function(i) {
    arc <- sprintf('<circle cx="110" cy="110" r="%s" stroke="%s" pathLength="100"',
                   94 - (i - 1) * 25, colors[i])
    paste0(arc, ' opacity=".21"/>', arc, ' stroke-dasharray="',
           round(min(100, amounts[i] / goals[i] * 100), 2), ' 100"/>')
  }, character(1))
  HTML(paste0('<svg viewBox="0 0 220 220" aria-hidden="true" style="width:min(100%,265px)">
    <g fill="none" stroke-width="21" stroke-linecap="round" transform="rotate(-90 110 110)">',
    paste(paths, collapse = ""), '</g></svg>'))
}

ui <- page_navbar(
  title = "Activity", id = "view", fillable = FALSE,
  nav_panel("Summary", icon = icon("heart"),
    layout_columns(col_widths = c(5, 7),
      card(card_header("Daily activity"),
           uiOutput("progress"),
           selectInput("day", "Day", week$Day, "Fri", selectize = FALSE, width = "100%")),
      div(
        card(card_header("Steps this week"), uiOutput("bars")),
        card(card_header("Daily target"),
             sliderInput("goal", "Steps", 3000, 15000, 10000, step = 500, width = "100%"),
             textOutput("remaining"))
      )
    )
  ),
  nav_panel("History", icon = icon("calendar"),
    card(card_header("Example week"), tableOutput("history")))
)

server <- function(input, output, session) {
  day <- reactive(week[week$Day == input$day, ])
  output$progress <- renderUI({
    a <- unlist(day()[2:4])
    target <- c(input$goal, 30, 10)
    div(style = "background:#121214;color:white;border-radius:1rem;padding:1rem;text-align:center",
        rings(a, target),
        lapply(1:3, function(i) {
          div(style = "display:flex;justify-content:space-between;padding:.25rem .5rem",
              span(names(a)[i]), strong(style = paste0("color:", colors[i]),
                                       format(a[i], big.mark = ","), " / ",
                                       format(target[i], big.mark = ",")))
        }))
  })
  output$bars <- renderUI({
    div(style = "display:flex;align-items:flex-end;gap:.6rem;text-align:center",
      lapply(seq_len(nrow(week)), function(i) {
        selected <- week$Day[i] == input$day
        color <- if (selected) "#f53360" else "#a2a2b660"
        div(style = "flex:1", title = paste(week$Steps[i], "steps"),
            div(style = sprintf("border-radius:8px;height:%dpx;background:%s",
                                round(week$Steps[i] / 54), color)),
            if (selected) strong(week$Day[i]) else week$Day[i])
      }))
  })
  output$remaining <- renderText({
    left <- input$goal - day()$Steps
    if (left > 0) paste(left, "steps to go on", input$day) else paste("Goal met on", input$day)
  })
  output$history <- renderTable(week, digits = 0)
}

shinyglass::glass_app(ui, server)
