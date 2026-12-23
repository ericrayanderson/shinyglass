pkgload::load_all("../../..", quiet = TRUE)
path <- system.file("examples/touch-dashboard.R", package = "shinyglass")
shiny::runApp(path, host = "127.0.0.1", port = as.integer(Sys.getenv("GLASS_MOBILE_PORT", "3953")), launch.browser = FALSE)
