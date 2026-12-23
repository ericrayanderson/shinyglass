test_that("Sass options and bslib color pairs survive theme composition", {
  theme <- glass_theme(design = "adaptive", version = 5, bg = "#edeef2", fg = "#242138",
                       base_font = "Georgia", "btn-font-weight" = 475,
                       "border-radius" = "8px", "card-spacer-x" = "2rem")
  vars <- bslib::bs_get_variables(theme, c(
    "body-bg", "body-color", "font-family-base", "btn-font-weight", "border-radius",
    "card-spacer-x", "card-cap-padding-x", "min-contrast-ratio"
  ))
  expect_equal(tolower(vars[["body-bg"]]), "#edeef2")
  # bslib derives the body ink from its neutral scale.
  native <- bslib::bs_theme(version = 5, preset = "bootstrap", bg = "#edeef2", fg = "#242138")
  host_vars <- bslib::bs_get_variables(native, "body-color")
  expect_equal(vars[["body-color"]], host_vars[["body-color"]])
  expect_match(vars[["font-family-base"]], "Georgia")
  expect_equal(vars[["btn-font-weight"]], "475")
  expect_equal(vars[["border-radius"]], "8px")
  expect_equal(vars[["card-spacer-x"]], "2rem")
  expect_equal(vars[["card-cap-padding-x"]], "2rem")
  expect_equal(vars[["min-contrast-ratio"]], "4.5")
  expect_error(glass_theme(version = 3), "Bootstrap 5")
  expect_error(glass_theme("auto", extra = TRUE, extra = FALSE), "uniquely")
})

test_that("bslib updates preserve idempotence and have a single runtime", {
  theme <- glass(bslib::bs_theme(version = 5, primary = "#006747"))
  later <- bslib::bs_theme_update(theme, primary = "#223344")
  expect_true(glass_inspect(later)$decorated)
  expect_identical(glass(later), later)
  page <- bslib::page_fillable(theme = later, bslib::card("Charts"))
  expect_identical(glass(page), page)
  names <- vapply(bslib::bs_theme_dependencies(later), function(x) x$name, character(1))
  expect_equal(sum(names == "shinyglass"), 1)
  expect_equal(sum(names == "bootstrap"), 1)
})

test_that("unbranded page defaults match Shiny for either Bootstrap version spelling", {
  appearance <- function(page) {
    theme <- .glass_bootstrap(glass(page))$theme
    bslib::bs_get_variables(theme, c("primary", "font-family-base"))
  }
  native <- appearance(shiny::fluidPage())
  expect_equal(appearance(bslib::page_navbar(bslib::nav_panel("Example", "Data"))), native)
  for (version in list("5", 5)) {
    expect_equal(appearance(bslib::page_fluid(theme = bslib::bs_theme(version))), native)
  }
  custom <- bslib::bs_theme(version = "5", primary = "#006747", base_font = "Georgia")
  expect_equal(appearance(bslib::page_fluid(theme = custom)),
               bslib::bs_get_variables(custom, names(native)))
})
