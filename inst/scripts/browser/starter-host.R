# Each app owns its own Shiny resource paths and package state.
args <- commandArgs(trailingOnly = TRUE)
if (!identical(Sys.getenv("SG_USE_INSTALLED"), "true")) {
  pkgload::load_all("../../..", quiet = TRUE)
}
app <- shinyglass::glass_demo(args[1], plain = args[2] == "plain")
shiny::runApp(app, host = "127.0.0.1", port = as.integer(args[3]), launch.browser = FALSE)
