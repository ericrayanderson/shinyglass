# Minimal teal app with shinyglass.
#
# Run:
#   shiny::runApp("inst/examples/teal-glass-demo.R")
#
# Requires: teal

if (!requireNamespace("teal", quietly = TRUE)) {
  stop("Install teal: install.packages(\"teal\")", call. = FALSE)
}

library(teal)

data <- teal_data()
data <- within(data, {
  IRIS <- iris
  MTCARS <- mtcars
})

app <- init(
  data = data,
  filter = teal_slices(
    teal_slice(dataname = "IRIS", varname = "Species"),
    teal_slice(dataname = "IRIS", varname = "Sepal.Length"),
    teal_slice(dataname = "MTCARS", varname = "gear", multiple = FALSE)
  ),
  modules = modules(
    example_module(label = "Example module")
  )
) |>
  modify_title(title = "Study explorer")

# Use the same launcher as any Shiny app. Keep the module and filter IDs.
shinyglass::glass_app(app$ui, app$server)
