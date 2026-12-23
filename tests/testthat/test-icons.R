test_that("all vector paths render and standalone icons have accessible names", {
  expect_length(glass_icon_names(), 45L)
  for (name in glass_icon_names()) {
    el <- glass_icon(name)
    expect_equal(el$attribs[["aria-hidden"]], "true")
    expect_true(nzchar(el$children[[1]]$attribs$d))
  }
  expect_match(as.character(glass_icon("chart", "Overview")), 'aria-label="Overview"')
  expect_error(glass_icon("unknown"), "Select an icon")
  expect_error(glass_icon("chart", size = 0), "positive")
})

test_that("blank icon labels are decorative and invalid labels fail early", {
  expect_identical(glass_icon("book", "  "), glass_icon("book"))
  for (label in list(NA_character_, 2, c("A", "B"))) {
    expect_error(glass_icon("book", label), "one text label")
  }
})
