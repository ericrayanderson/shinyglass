# Serve the actual local data apps, using the profile shipped with each image.
args <- commandArgs(trailingOnly = TRUE)
root <- normalizePath("../../..")
if (!identical(Sys.getenv("SG_USE_INSTALLED"), "true")) pkgload::load_all(root, quiet = TRUE)
folder <- file.path(root, "pkgdown", "assets", "community")
cases <- jsonlite::read_json(file.path(folder, "examples.json"))
case <- cases[[as.integer(args[[1]])]]
options(shinyglass.defaults = shinyglass::glass_import_profile(
  file = file.path(folder, "presets", paste0(case$profile, ".json"))
))
shiny::runApp(
  file.path(root, "inst", "shinyapps", case$app, "app-glass.R"),
  host = "127.0.0.1", port = as.integer(args[[2]]), launch.browser = FALSE
)
