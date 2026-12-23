library(shiny)
library(bslib)

# Sample listings and a fixed-rate, 30-year loan.
listings <- data.frame(
  Home = c("Market loft", "Orchard cottage", "Bay townhouse"),
  Beds = c(1, 2, 3), Area = c(830, 1310, 1820), Price = c(285000, 432000, 585000)
)
money <- function(x) paste0("$", format(round(x), big.mark = ",", trim = TRUE))

ui <- page_navbar(
  title = "House hunt", id = "view", fillable = FALSE,
  nav_panel("Browse", icon = icon("house"),
    layout_columns(col_widths = c(5, 7),
      card(card_header("Search"),
           sliderInput("budget", "Maximum price", 250000, 700000, 500000,
                       step = 5000, pre = "$", width = "100%"),
           selectInput("home", "Listing", listings$Home[1:2], selectize = FALSE),
           sliderInput("deposit", "Down payment", 0, 100, 20, post = "%"),
           numericInput("rate", "Annual interest (%)", 6, min = 0, max = 30, step = 0.25)),
      card(card_header(textOutput("matches")), uiOutput("details"),
           actionButton("save", "Toggle favorite"),
           div(role = "status", textOutput("saved")))
    ),
    tags$small("Illustrative principal and interest over 30 years. Excludes tax, insurance and fees.")
  ),
  nav_panel("Favorites", icon = icon("heart"),
    card(card_header("Saved listings"), uiOutput("favorites")))
)

server <- function(input, output, session) {
  shortlist <- reactiveVal(character())
  available <- reactive(listings$Home[listings$Price <= input$budget])
  selected <- reactive(match(input$home, listings$Home))
  observeEvent(available(), {
    choices <- available()
    value <- if (isTRUE(input$home %in% choices)) input$home else head(choices, 1)
    updateSelectInput(session, "home", choices = choices, selected = value)
  })
  output$matches <- renderText(paste(length(available()), "within budget"))
  output$details <- renderUI({
    if (!length(available())) return(p("Increase your budget to see listings."))
    req(input$home %in% available())
    x <- listings[selected(), ]
    rate <- input$rate / 1200
    if (!is.finite(rate) || rate < 0 || rate > 0.025) return(p("Enter a rate from 0 to 30%."))
    loan <- x$Price * (1 - input$deposit / 100)
    payment <- if (rate == 0) loan / 360 else loan * rate / -expm1(-360 * log1p(rate))
    tagList(h2(x$Home), h3(money(x$Price)), p(sprintf("%d bed, %d sq ft", x$Beds, x$Area)),
            hr(), p("Estimated monthly payment"), h2(money(payment)))
  })
  observeEvent(input$save, {
    home <- input$home
    req(home %in% available())
    saved <- shortlist()
    shortlist(if (home %in% saved) setdiff(saved, home) else c(saved, home))
  })
  output$saved <- renderText(paste(length(shortlist()), "saved"))
  output$favorites <- renderUI({
    if (!length(shortlist())) return(p("No favorites yet."))
    lapply(shortlist(), function(name) {
      p(strong(name), " ", money(listings$Price[match(name, listings$Home)]))
    })
  })
}

shinyglass::glass_app(ui, server)
