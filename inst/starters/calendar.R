library(shiny)
library(bslib)

ui <- page_navbar(
  title = "Day planner", id = "view", fillable = FALSE,
  nav_panel("Month", icon = icon("calendar-days"),
    layout_columns(col_widths = c(7, 5),
      card(card_header(textOutput("month")), uiOutput("grid"),
           tags$small("The circle marks the selected date. Bold dates have events.")),
      card(card_header("Selected day"),
           dateInput("date", "Date", value = Sys.Date(), weekstart = 1),
           uiOutput("today"), textInput("event", "New event"),
           selectInput("time", "Time", sprintf("%02d:00", 7:20), selected = "10:00", selectize = FALSE),
           actionButton("add", "Add event", class = "btn-primary"),
           div(role = "status", textOutput("feedback")))
    )
  ),
  nav_panel("Agenda", icon = icon("list"),
    card(card_header("All events"), uiOutput("agenda")))
)

server <- function(input, output, session) {
  events <- reactiveVal(data.frame(Date = Sys.Date(), Time = "09:00", Event = "Planning meeting"))
  feedback <- reactiveVal("Events last for this session.")
  output$month <- renderText(format(req(input$date), "%B %Y"))
  output$grid <- renderUI({
    day <- req(input$date)
    first <- as.Date(format(day, "%Y-%m-01"))
    last <- seq(first, by = "month", length.out = 2)[2] - 1
    start <- as.integer(format(first, "%u")) - 1
    dates <- seq(first - start, last, by = "day")
    dates <- c(dates, rep(as.Date(NA), (-length(dates)) %% 7))
    rows <- lapply(seq(1, length(dates), 7), function(i) {
      tags$tr(lapply(i:(i + 6), function(j) {
        d <- dates[j]
        if (is.na(d) || d < first) return(tags$td())
        n <- sum(events()$Date == d)
        style <- if (d == day) "background:#0860c8;color:white;border-radius:50%" else ""
        label <- as.integer(format(d, "%d"))
        tags$td(span(style = paste0("display:inline-grid;place-items:center;width:1.9em;height:1.9em;", style),
                     "aria-current" = if (d == day) "date",
                     if (n) strong(label) else label,
                     if (n) span(class = "visually-hidden", paste(n, "events"))))
      }))
    })
    tags$table(style = "width:100%;text-align:center;line-height:2.5",
               tags$thead(tags$tr(lapply(c("Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"), tags$th))),
               tags$tbody(rows))
  })
  observeEvent(input$add, {
    name <- trimws(input$event)
    req(input$date, input$time)
    if (!nzchar(name)) return(feedback("Enter an event name."))
    row <- data.frame(Date = input$date, Time = input$time, Event = name)
    entries <- rbind(events(), row)
    events(entries[order(entries$Date, entries$Time), ])
    updateTextInput(session, "event", value = "")
    feedback(paste("Added", name))
  })
  output$feedback <- renderText(feedback())
  output$today <- renderUI({
    x <- events()[events()$Date == req(input$date), ]
    if (!nrow(x)) return(p("No events."))
    lapply(seq_len(nrow(x)), function(i) p(strong(x$Time[i]), " ", x$Event[i]))
  })
  output$agenda <- renderUI({
    x <- events()
    lapply(seq_len(nrow(x)), function(i) p(strong(format(x$Date[i])), " ", x$Time[i], " ", x$Event[i]))
  })
}

shinyglass::glass_app(ui, server)
