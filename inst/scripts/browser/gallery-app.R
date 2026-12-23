pkgload::load_all("../../..", quiet = TRUE)
path <- system.file("examples/component-gallery.R", package = "shinyglass")
shiny::runApp(path, host = "127.0.0.1", port = 3952, launch.browser = FALSE)
