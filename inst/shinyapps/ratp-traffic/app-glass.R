# Load the local adaptation. The theme only changes the final app call.
library(shiny)
source("global.R", local = TRUE)
ui <- source("ui.R", local = TRUE)$value
server <- source("server.R", local = TRUE)$value

shinyglass::glass_app(ui, server)
