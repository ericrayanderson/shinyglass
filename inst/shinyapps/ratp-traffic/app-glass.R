# The original ui.R and server.R stay unchanged.
library(shiny)
source("global.R", local = TRUE)
ui <- source("ui.R", local = TRUE)$value
server <- source("server.R", local = TRUE)$value

shinyglass::glass_app(ui, server)
