test_that("components preserve IDs and encode user text", {
  ns <- shiny::NS("team")
  controls <- list(
    glass_filter_chips(ns("chips"), "Team", c("R", "Python")),
    glass_color_picker(ns("color"), "Color"),
    glass_stepper(ns("step"), "Quantity"),
    glass_search_field(ns("query")),
    glass_range_slider(ns("range"), "Range", 0, 10, c(1, 4)),
    glass_confirmation_dialog(ns("accept"), "Save", "Save?", "<script>"),
    glass_switch(ns("visible"), "Visible")
  )
  html <- as.character(htmltools::renderTags(htmltools::tagList(controls))$html)
  for (id in c("chips","color","step","query","range","accept","visible")) {
    expect_match(html, paste0('id="', ns(id), '"'), fixed = TRUE)
  }
  expect_match(html, "&lt;script&gt;", fixed = TRUE)
  expect_match(as.character(glass_sparkline(c(4,4))), "16.00")
  expect_match(as.character(glass_metric("Sales", 5, previous = 6)), "Down")
  expect_error(glass_legend("Test", "#bad;position:absolute"))
  expect_error(glass_range_slider("x", "Range", 0, 10, c(2,1)))
  expect_error(glass_color_picker("x", "Color", "blue"))
  expect_error(glass_progress(110))
  expect_error(glass_sparkline(NA_real_))
  expect_error(glass_skeleton(0))
})

test_that("the gallery is runnable", {
  path <- system.file("examples/component-gallery.R", package = "shinyglass")
  app <- source(path, local = new.env(parent = globalenv()))$value
  expect_s3_class(app, "shiny.appobj")
})
