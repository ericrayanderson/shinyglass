# One process per framework. This also tests discovery in installed packages.
args <- commandArgs(trailingOnly = TRUE)
if (!identical(Sys.getenv("SG_USE_INSTALLED"), "true")) pkgload::load_all("../../..", quiet = TRUE)
dir <- system.file("examples", args[[1]], package = "shinyglass", mustWork = TRUE)
shiny::runApp(dir, host = "127.0.0.1", port = as.integer(args[[2]]), launch.browser = FALSE)
