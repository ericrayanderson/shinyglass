library(shiny)
library(bslib)

ui <- page_navbar(
  title = "Control room", id = "view", fillable = FALSE,
  nav_panel("Inputs", icon = icon("sliders"),
    layout_sidebar(
      sidebar = sidebar(
        textInput("name", "Project", "Seaside"),
        selectInput("color", "Swatch", c("Ocean", "Leaf", "Berry")),
        radioButtons("shape", "Style", c("Round", "Square"), inline = TRUE),
        sliderInput("size", "Size", 40, 150, 90, step = 5),
        checkboxInput("label", "Show label", TRUE),
        actionButton("review", "Review", class = "btn-primary"),
        actionButton("notify", "Test notification")
      ),
      layout_columns(value_box("Swatch", textOutput("tone")),
                     value_box("Diameter", textOutput("width")),
                     value_box("Styles", "6")),
      layout_columns(
        card(card_header("Preview"), uiOutput("sample"), full_screen = TRUE),
        card(card_header("Delivery"),
             dateRangeInput("range", "Schedule"),
             checkboxGroupInput("formats", "Formats", c("PDF", "SVG", "PNG"), "SVG", inline = TRUE),
             numericInput("copies", "Copies", 1, min = 1, max = 25),
             textAreaInput("brief", "Production note", rows = 2))
      )
    )
  ),
  nav_panel("Panels", icon = icon("layer-group"),
    layout_columns(
      accordion(
        accordion_panel("Project settings", textOutput("summary")),
        accordion_panel("Notes", textOutput("notes"))
      ),
      navset_card_underline(
        nav_panel("Colors", tableOutput("palette")),
        nav_panel("Sizes", p("Use the slider for sizes from 40 to 150 pixels."))
      )
    )
  ),
  nav_panel("About", icon = icon("circle-info"),
    card(card_header("Keyboard"), p("Use Tab to reach a control and the arrow keys to adjust it."),
         p("The preview can expand to full screen. Escape returns to the form.")))
)

server <- function(input, output, session) {
  colors <- c(Ocean = "#1674df", Leaf = "#229a75", Berry = "#af3b68")
  output$tone <- renderText(input$color)
  output$width <- renderText(paste(input$size, "px"))
  output$sample <- renderUI({
    req(input$color %in% names(colors))
    radius <- if (input$shape == "Round") "50%" else "8%"
    style <- sprintf("width:%dpx;height:%dpx;background:%s;border-radius:%s;margin:auto",
                     input$size, input$size, colors[input$color], radius)
    div(style = "padding:1rem;text-align:center", div(style = style),
        if (input$label) h3(input$name))
  })
  summary <- reactive(paste(input$name, input$color, input$shape, input$size, "px"))
  output$summary <- renderText(summary())
  output$notes <- renderText(if (nzchar(input$brief)) input$brief else "No production notes.")
  output$palette <- renderTable(data.frame(Name = names(colors), Hex = unname(colors)))
  observeEvent(input$review, {
    showModal(modalDialog(title = "Review project", p(summary()),
      p(paste(input$copies, "copies", paste(input$formats, collapse = ", "))),
      p(paste(format(input$range), collapse = " to ")), p(input$brief), easyClose = TRUE))
  })
  observeEvent(input$notify, showNotification("Preview ready", type = "message"))
}

shinyglass::glass_app(ui, server)
