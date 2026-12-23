test_that("mobile helpers opt in without changing the navbar", {
  mobile <- glass_mobile("Observations")
  expect_match(as.character(mobile), 'data-swipe="false"')
  expect_match(as.character(mobile), 'data-haptics="false"')
  expect_match(as.character(mobile), 'data-navigation="auto"')
  expect_match(as.character(mobile), 'class="sg-heading"')
  expect_error(glass_mobile(sticky = NA), "Mobile switches")
  expect_identical(htmltools::findDependencies(mobile)[[1]]$script, "glass-mobile.js")
})
