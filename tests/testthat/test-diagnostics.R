test_that("browser diagnostics attach only to the requested UI", {
  identify <- function(tag) {
    deps <- htmltools::renderTags(tag)$dependencies
    vapply(deps, function(dep) dep$name, character(1))
  }
  original <- shiny::fluidPage(shiny::textInput("q", "Find"))
  expect_false("shinyglass-diagnostics" %in% identify(glass(original)))
  page <- shiny::fluidPage(glass_diagnostics(), glass_diagnostics("Inspect <example>"))
  expect_equal(sum(identify(page) == "shinyglass-diagnostics"), 1)
  html <- as.character(htmltools::renderTags(page)$html)
  expect_match(html, "Inspect &lt;example&gt;", fixed = TRUE)
  expect_match(html, 'aria-haspopup="dialog"', fixed = TRUE)
  for (label in list("", NULL, 1, NA, "  ", c("a", "b"))) {
    expect_error(glass_diagnostics(label), "nonempty")
  }
})
