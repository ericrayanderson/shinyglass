shinyUI(page_navbar(
  title = heading,
  header = tags$link(rel = "stylesheet", href = "accent.css"),
  nav_panel("Run", actionButton("step", "Next stop"), textOutput("where")),
  nav_panel("Plan", if (length(stops) == 3L) "Three stops")
))
