args <- commandArgs(trailingOnly = TRUE)
if (!identical(Sys.getenv("SG_USE_INSTALLED"), "true")) {
  pkgload::load_all("../../..", quiet = TRUE)
}
project <- shinyglass::glass_project(tempfile("project-"), args[1])
shiny::runApp(project, host = "127.0.0.1", port = as.integer(args[2]), launch.browser = FALSE)
