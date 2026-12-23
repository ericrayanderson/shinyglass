# Minimal bs4Dash dashboard with shinyglass overlay CSS (no Bootstrap 5 reboot).
# Stress-tests AdminLTE3 boxes, value boxes, and sidebar under glass rules.
#
# Run:
#   shiny::runApp(system.file("examples", "bs4dash-glass-demo.R", package = "shinyglass"))
#
# Requires: bs4Dash

if (!requireNamespace("bs4Dash", quietly = TRUE)) {
  stop("Install bs4Dash: install.packages(\"bs4Dash\")", call. = FALSE)
}
if (!requireNamespace("shinyglass", quietly = TRUE)) {
  stop("Install shinyglass first.", call. = FALSE)
}

library(shiny)

glass_preset <- match.arg(Sys.getenv("SHINYGLASS_PRESET", "auto"), c("auto", "light", "dark"))
use_dark <- identical(glass_preset, "dark")

ui <- bs4Dash::dashboardPage(
  title = "bs4Dash + shinyglass",
  dark = use_dark,
  help = NULL,
  fullscreen = TRUE,
  scrollToTop = TRUE,
  header = bs4Dash::dashboardHeader(
    title = "Service health"
  ),
  sidebar = bs4Dash::dashboardSidebar(
    skin = if (use_dark) "dark" else "light",
    bs4Dash::sidebarMenu(
      id = "sidebar_menu",
      bs4Dash::menuItem("Dashboard", tabName = "dash", icon = icon("chart-line")),
      bs4Dash::menuItem("Boxes", tabName = "boxes", icon = icon("box"))
    )
  ),
  body = bs4Dash::dashboardBody(
    bs4Dash::tabItems(
      bs4Dash::tabItem(
        tabName = "dash",
        fluidRow(
          bs4Dash::valueBox(
            value = 128,
            subtitle = "Active users",
            color = "primary",
            icon = icon("users"),
            width = 4
          ),
          bs4Dash::valueBox(
            value = "98%",
            subtitle = "Uptime",
            color = "success",
            icon = icon("server"),
            width = 4
          ),
          bs4Dash::valueBox(
            value = 7,
            subtitle = "Open issues",
            color = "warning",
            icon = icon("bug"),
            width = 4
          )
        ),
        fluidRow(
          bs4Dash::box(
            title = "Response times",
            status = "primary",
            solidHeader = TRUE,
            collapsible = TRUE,
            width = 8,
            sliderInput("n", "Observations", 50, 500, 150, width = "100%"),
            plotOutput("hist", height = 280)
          ),
          bs4Dash::box(
            title = "Notes",
            status = "info",
            width = 4,
            collapsible = TRUE,
            p("The chart shows a simulated distribution of request latency. Use the sidebar to explore the other panels."),
            shiny::actionButton("notify", "Show notification", class = "btn-primary")
          )
        )
      ),
      bs4Dash::tabItem(
        tabName = "boxes",
        fluidRow(
          bs4Dash::box(
            title = "Closable box",
            width = 6,
            status = "danger",
            closable = TRUE,
            collapsible = TRUE,
            "Close this panel using the button in its header."
          ),
          bs4Dash::box(
            title = "Solid header",
            width = 6,
            status = "success",
            solidHeader = TRUE,
            collapsible = TRUE,
            "Collapse this panel to make more room for the plot."
          )
        )
      )
    )
  ),
  controlbar = bs4Dash::dashboardControlbar(
    skin = if (use_dark) "dark" else "light",
    bs4Dash::controlbarMenu(
      id = "controlbar_menu",
      bs4Dash::controlbarItem(
        title = "Theme",
        p(paste("Appearance", glass_preset))
      )
    )
  ),
  footer = bs4Dash::dashboardFooter(
    left = "shinyglass",
    right = "bs4Dash"
  )
)

server <- function(input, output, session) {
  output$hist <- renderPlot({
    hist(
      stats::qlnorm(stats::ppoints(input$n), log(145), .32),
      col = "#007AFF",
      border = NA,
      main = NULL,
      xlab = "Latency (ms)"
    )
  })

  observeEvent(input$notify, {
    showNotification("Glass + bs4Dash notification", type = "message")
  })
}

shinyglass::glass_app(ui, server, preset = glass_preset)
