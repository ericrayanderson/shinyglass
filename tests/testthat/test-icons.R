test_that("all vector paths render and standalone icons have accessible names", {
  expect_length(glass_icon_names(), 32L)
  for (name in glass_icon_names()) {
    el <- glass_icon(name)
    expect_equal(el$attribs[["aria-hidden"]], "true")
    expect_true(nzchar(el$children[[1]]$attribs$d))
  }
  expect_match(as.character(glass_icon("chart", "Overview")), 'aria-label="Overview"')
  expect_error(glass_icon("unknown"), "Select an icon")
  expect_error(glass_icon("chart", size = 0), "positive")
})
