# shinydashboardPlus + glass overlay (AdminLTE denser chrome).
#
# Run:
#   shiny::runApp(system.file("examples", "shinydashboardPlus-glass-demo.R", package = "shinyglass"))
#
# Requires: shinydashboardPlus, shinydashboard

if (!requireNamespace("shinydashboardPlus", quietly = TRUE)) {
  stop("Install shinydashboardPlus: install.packages('shinydashboardPlus')", call. = FALSE)
}
if (!requireNamespace("shinydashboard", quietly = TRUE)) {
  stop("Install shinydashboard: install.packages('shinydashboard')", call. = FALSE)
}
if (!requireNamespace("shinyglass", quietly = TRUE)) {
  stop("Install shinyglass first.", call. = FALSE)
}

library(shiny)

glass_preset <- match.arg(Sys.getenv("SHINYGLASS_PRESET", "auto"), c("auto", "light", "dark"))

ui <- shinydashboardPlus::dashboardPage(
  title = "shinydashboardPlus + glass",
  header = shinydashboardPlus::dashboardHeader(
    title = "Glass + Plus",
    shinydashboard::dropdownMenu(
      type = "notifications",
      badgeStatus = "primary",
      shinydashboardPlus::notificationItem(text = "Glass overlay active", icon = icon("glass-water"))
    ),
    shinydashboardPlus::userOutput("user")
  ),
  sidebar = shinydashboardPlus::dashboardSidebar(
    shinydashboard::sidebarMenu(
      id = "tabs",
      shinydashboard::menuItem("Dashboard", tabName = "dash", icon = icon("gauge"), selected = TRUE),
      shinydashboard::menuItem("Widgets", tabName = "widgets", icon = icon("sliders"))
    )
  ),
  body = shinydashboard::dashboardBody(
    shinydashboard::tabItems(
      shinydashboard::tabItem(
        "dash",
        fluidRow(
          shinydashboard::valueBox(150, "Observations", icon = icon("database"), color = "blue", width = 4),
          shinydashboard::valueBox(3, "Species", icon = icon("seedling"), color = "green", width = 4),
          shinydashboard::valueBox("5.8 cm", "Avg sepal", icon = icon("ruler"), color = "aqua", width = 4)
        ),
        fluidRow(
          shinydashboardPlus::box(
            title = "Flower measurements",
            status = "primary",
            solidHeader = TRUE,
            width = 6,
            collapsible = TRUE,
            tableOutput("tbl")
          ),
          shinydashboardPlus::box(
            title = "Filter readings",
            status = "info",
            solidHeader = FALSE,
            width = 6,
            selectInput("species", "Species", levels(iris$Species)),
            sliderInput("n", "Rows", 1, 20, 5, ticks = FALSE),
            p(class = "text-muted", "Preset: ", strong(glass_preset))
          )
        )
      ),
      shinydashboard::tabItem(
        "widgets",
        fluidRow(
          shinydashboardPlus::box(
            title = "Description blocks",
            width = 12,
            fluidRow(
              shiny::column(4, shinydashboardPlus::descriptionBlock(number = "150", header = "n", text = "rows", rightBorder = TRUE)),
              shiny::column(4, shinydashboardPlus::descriptionBlock(number = "3", header = "k", text = "groups", rightBorder = TRUE)),
              shiny::column(4, shinydashboardPlus::descriptionBlock(number = "4", header = "p", text = "features", rightBorder = FALSE))
            )
          )
        )
      )
    )
  ),
  controlbar = shinydashboardPlus::dashboardControlbar(
    skin = if (identical(glass_preset, "dark")) "dark" else "light",
    shinydashboardPlus::controlbarMenu(
      id = "cb_menu",
      shinydashboardPlus::controlbarItem(
        "Theme",
        p("Auto follows the device appearance."),
        p(class = "text-muted", "The original dashboard controls stay available.")
      )
    )
  ),
  footer = shinydashboardPlus::dashboardFooter(left = "shinyglass", right = "shinydashboardPlus")
)

server <- function(input, output, session) {
  output$user <- shinydashboardPlus::renderUser({
    shinydashboardPlus::dashboardUser(
      name = "Glass User",
      image = paste0("data:image/svg+xml,", utils::URLencode(
        paste0("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'>",
               "<circle cx='24' cy='24' r='24' fill='#2466bb'/>",
               "<path d='M13 41Q24 22 35 41' fill='white'/>",
               "<circle cx='24' cy='18' r='8' fill='white'/></svg>"), reserved = TRUE)),
      title = "Demo",
      subtitle = "shinyglass"
    )
  })

  output$tbl <- renderTable({
    req(input$species)
    d <- iris[iris$Species == input$species, c("Sepal.Length", "Petal.Length", "Petal.Width")]
    names(d) <- c("Sepal (cm)", "Petal (cm)", "Width (cm)")
    head(d, as.integer(input$n))
  })
}

shinyglass::glass_app(ui, server, preset = glass_preset)
