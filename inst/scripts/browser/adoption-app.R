# Native Shiny and bslib UI on purpose. The launcher is the only design choice.
pkgload::load_all("../../..", quiet = TRUE)
library(shiny)
library(bslib)

args <- commandArgs(trailingOnly = TRUE)
port <- if (length(args)) as.integer(args[[1L]]) else 3955L
host_app <- if (length(args) > 1L) args[[2L]] else "native"

filters <- function() {
  tagList(
    selectInput("metric", "Measure", c("Temperature" = "Temp", "Wind" = "Wind")),
    sliderInput("month", "Month", 5, 9, 7, step = 1, ticks = FALSE),
    radioButtons("range", "Period", c("Full month", "First half"), inline = TRUE),
    checkboxInput("avg", "Show average", TRUE),
    textInput("station", "Station", "LaGuardia"),
    actionButton("detail", "Station details"),
    actionButton("refresh", "Update", class = "btn-primary")
  )
}

summary_view <- function() {
  tagList(
    layout_columns(
      value_box("Average", textOutput("mean", inline = TRUE)),
      value_box("Highest", textOutput("peak", inline = TRUE)),
      value_box("Observations", textOutput("total", inline = TRUE)),
      col_widths = c(4, 4, 4)
    ),
    card(full_screen = TRUE,
         card_header(textOutput("heading", inline = TRUE)),
         plotOutput("trend", height = 295)),
    card(card_header("Recent readings"), tableOutput("rows"))
  )
}

ui <- function(request) {
  query <- parseQueryString(request$QUERY_STRING)
  host <- if (host_app == "native") query$host else host_app
  if (is.null(host)) host <- "bslib"
  if (host == "custom-template") {
    return(htmlTemplate(
      text_ = "<main>{{ field }} {{ result }}</main>",
      field = textInput("site", "Station", "Harbor"),
      result = textOutput("selected_site")
    ))
  }
  if (host == "widgets") {
    return(fluidPage(
      h1("Annual survey"),
      navlistPanel(
        id = "sections", widths = c(2, 10),
        tabPanel("Results",
          fluidRow(
            column(6, shinyWidgets::statiCard("127", "Observations", icon = icon("chart-line"),
                                               animate = TRUE, id = "observed")),
            column(6, shinyWidgets::statiCard(3, "Places", icon = icon("map")))
          ),
          actionButton("change_total", "Add samples"),
          shinyWidgets::virtualSelectInput("site", "Site", c("Beach", "Jetty", "Lagoon")),
          textOutput("selected_site")
        ),
        tabPanel("Map", p("Map view")),
        tabPanel("Data", p("Data view"))
      )
    ))
  }
  if (host == "bs3" && identical(query$wrap, "1")) {
    return(navbarPage(
      "Le M\u00e9tro parisien en 2017", collapsible = TRUE, id = "trip_tabs",
      theme = bs_theme(version = 3),
      tabPanel("Map", actionButton("route", "Choose a line")),
      tabPanel("Info", p("More information"))
    ))
  }
  if (host == "choices") {
    return(fluidPage(
      lang = "en", titlePanel("Trip preferences"),
      fluidRow(
        column(4, wellPanel(
          checkboxGroupInput("transit", "Transport",
                             c("Bus", "Tram", "Bike", "Train"), selected = "Tram", inline = TRUE),
          radioButtons("ticket", "Ticket", c("Daily", "Weekly", "Monthly"), inline = TRUE),
          checkboxInput("remind", "Travel reminders", TRUE)
        )),
        column(4, wellPanel(
          radioButtons("station_choice", "Departure",
            c("Market Street", "Hilltop", "Airport bus and regional rail interchange")),
          checkboxGroupInput("activities", "Activities",
                             c("Walking", "Swimming", "Night market"), "Night market"),
          actionButton("change", "Update destinations")
        )),
        column(4, wellPanel(
          radioButtons("regions", "Destination", inline = TRUE, selected = character(0), choices =
            c("East", "North", "West", "South", "Central", "Airport")),
          div(dir = "rtl", lang = "ar",
            checkboxGroupInput("ar", "\u0627\u0644\u0645\u062f\u0646",
                                 c("\u0641\u0627\u0633", "\u0637\u0646\u062c\u0629"), inline = TRUE))
        ))
      ),
      textOutput("journey")
    ))
  }
  if (host == "delivery") {
    return(fluidPage(lang = "en", titlePanel("Expedition"),
      filters(), textOutput("heading"),
      div(style = "height: 5000px"),
      glass_lens(actionButton("inspect", "Inspect"), image = "delivery-img.svg"),
      glass_lens(actionButton("pin", "Pin"), image = "delivery-img.svg")
    ))
  }
  if (host == "ranges") {
    return(fluidPage(lang = "en",
      titlePanel("Observations"), textOutput("heading"),
      sliderInput("month", "Month", 5, 9, 7),
      sliderInput("days", "Days", 1, 31, c(10, 20)),
      textOutput("selection"),
      sliderInput("percent", "Change in price", -40, 40, 0, step = 1, post = "%", width = "100%"),
      textOutput("percent_value"),
      actionButton("reset", "Set range"),
      actionButton("append", "Add a slider"),
      uiOutput("inserted"),
      sliderInput("budget", "Maximum price", 250000, 700000, 500000,
                  step = 5000, pre = "$", width = "100%")
    ))
  }
  if (host %in% c("inline", "fr", "custom", "nested", "ar")) {
    panel <- sidebarLayout(
      sidebarPanel(filters()),
      mainPanel(h3(textOutput("heading", inline = TRUE)), plotOutput("trend"))
    )
    language <- switch(host, fr = "fr-CA", ar = "ar", "en")
    return(fluidPage(
      lang = language,
      if (host == "inline") glass_mobile(sidebar = "inline"),
      titlePanel(switch(host, fr = "Météo", ar = "\u0627\u0644\u0647\u0648\u0627\u0621", "Air quality")),
      switch(host,
        nested = div(panel),
        custom = fluidRow(column(4, wellPanel(filters())),
                          column(8, textOutput("heading"), plotOutput("trend"))),
        panel)
    ))
  }
  if (host %in% c("shiny", "bs3", "bs4")) {
    return(fluidPage(
      theme = if (host != "shiny") bs_theme(version = if (host == "bs3") 3 else 4),
      lang = "en", titlePanel("Air quality"),
      sidebarLayout(
        sidebarPanel(filters()),
        mainPanel(h3(textOutput("heading", inline = TRUE)),
                  plotOutput("trend", height = 290),
                  h4("Recent readings"), tableOutput("rows"))
      )
    ))
  }
  if (host == "navbar") {
    return(navbarPage(
      "Air quality", lang = "en", id = "pages", collapsible = TRUE,
      tabPanel("Overview", summary_view(), icon = icon("chart-line")),
      tabPanel("Readings", tableOutput("all"), icon = icon("table")),
      tabPanel("Filters", filters(), icon = icon("sliders"))
    ))
  }
  if (host %in% c("right", "stay", "optout")) {
    content <- page_sidebar(
      lang = "en", title = "Air quality",
      sidebar = sidebar(filters(), position = "right", open = list(desktop = "open", mobile = "closed")),
      if (host == "stay") glass_mobile(sidebar = "inline"),
      summary_view()
    )
    if (host == "optout") {
      content <- htmltools::tagQuery(content)$find(".bslib-sidebar-layout")$
        addAttrs("data-glass-no-mobile" = "")$allTags()
    }
    return(content)
  }
  if (host == "sidebar") {
    return(page_sidebar(lang = "en", title = "Air quality", sidebar = sidebar(filters()), summary_view()))
  }
  if (host %in% c("shinydashboard", "shinydashboardPlus", "bs4Dash")) {
    build <- function(name, ...) {
      pkg <- if (name %in% getNamespaceExports(host)) host else "shinydashboard"
      getExportedValue(pkg, name)(...)
    }
    return(build("dashboardPage",
      build("dashboardHeader", title = "Air quality"),
      build("dashboardSidebar", filters()),
      build("dashboardBody",
        build("box", title = textOutput("heading", inline = TRUE),
              plotOutput("trend", height = 310), width = 12),
        build("box", title = "Recent readings", tableOutput("rows"), width = 12))))
  }
  page_navbar(
    title = "Air quality", lang = "en", id = "pages", fillable = FALSE,
    nav_panel("Overview", layout_sidebar(sidebar = sidebar(filters()), summary_view()),
              icon = icon("chart-line")),
    nav_panel("Readings", card(card_header("Daily observations"), tableOutput("all")),
              icon = icon("table")),
    nav_panel("About", card(card_header("About the station"),
              "Measurements from the New York air quality study, May to September, 1973."),
              icon = icon("circle-info"))
  )
}

server <- function(input, output, session) {
  observeEvent(input$change_total, shinyWidgets::updateStatiCard("observed", "192"))
  output$selected_site <- renderText(input$site)
  output$journey <- renderText(paste(c(input$transit, input$ticket, input$station_choice,
                                        input$activities, input$regions), collapse = ", "))
  observeEvent(input$change, {
    updateRadioButtons(session, "regions", choices = c("Harbor", "Lake"), inline = TRUE)
  })
  output$selection <- renderText(paste(input$days, collapse = " to "))
  observeEvent(input$reset, updateSliderInput(session, "days", value = c(2, 24)))
  output$inserted <- renderUI({
    req(input$append)
    sliderInput("amount", "Amount", 0, 1, .3, step = .05)
  })
  series <- reactive({
    req(input$month, input$metric, input$range)
    d <- subset(datasets::airquality, Month == input$month)
    if (input$range == "First half") d <- head(d, 15)
    d
  })
  values <- reactive(series()[[input$metric]])
  unit <- reactive(if (input$metric == "Temp") "\u00b0F" else " mph")
  output$percent_value <- renderText(req(input$percent))
  output$mean <- renderText(paste0(round(mean(values()), 1), unit()))
  output$peak <- renderText(paste0(max(values()), unit()))
  output$total <- renderText(length(values()))
  output$heading <- renderText(paste(input$station, month.name[input$month], "1973"))
  output$trend <- renderPlot({
    y <- values()
    par(mar = c(2, 2.5, .7, .5), las = 1, mgp = c(1.6, .4, 0), tcl = 0,
        col.axis = "#60646d", cex.axis = .95, bty = "n")
    plot(y, type = "n", axes = FALSE, xlab = "", ylab = "", xaxs = "i",
         ylim = range(y) + c(-1, 1))
    axis(2, col = NA)
    axis(1, col = NA)
    abline(h = axTicks(2), col = "#e7e8eb", lty = 1)
    for (i in seq_len(48)) {
      r <- par("usr")[3:4]
      clip(0, length(y), r[1] + diff(r) * (i - 1) / 48, r[1] + diff(r) * i / 48)
      polygon(c(1, seq_along(y), length(y)), c(r[1], y, r[1]), border = NA,
              col = grDevices::rgb(0, .48, 1, .015 + .27 * i / 48))
    }
    clip(0, length(y), r[1], r[2])
    if (isTRUE(input$avg)) abline(h = mean(y), col = "#ef6300", lty = 2, lwd = 2)
    lines(y, lwd = 3, col = "#007aff")
  }, bg = "white")
  output$rows <- renderTable(tail(series()[c("Day", "Temp", "Wind", "Ozone")], 5),
                             digits = 1, na = "\u2014")
  output$all <- renderTable(series(), digits = 1, na = "\u2014")
  observeEvent(input$detail, showModal(modalDialog(title = "Station details",
      textInput("alias", "Display name", input$station),
      selectInput("region", "Region", c("New York", "New Jersey")),
      footer = tagList(modalButton("Cancel"),
                       actionButton("save", "Save", class = "btn-primary")))))
  observeEvent(input$save, {
    updateTextInput(session, "station", value = input$alias)
    removeModal()
  })
  observeEvent(input$refresh, showNotification("Readings updated", type = "message"))
}

app <- shinyglass::glass_app(ui, server)
plain <- shinyApp(ui, server)
handler <- app$httpHandler
app$httpHandler <- function(req) {
  if (identical(parseQueryString(req$QUERY_STRING)$plain, "1")) plain$httpHandler(req)
  else handler(req)
}
runApp(app, host = "127.0.0.1", port = port, launch.browser = FALSE)
