app <- system.file("examples/air.R", package = "shinyglassviz", mustWork = TRUE)
shiny::runApp(app, host = "127.0.0.1", port = 4266L, launch.browser = FALSE)
