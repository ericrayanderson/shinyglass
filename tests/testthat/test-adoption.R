test_that("a page keeps its IDs, one Bootstrap and one runtime", {
  input <- shiny::textInput("keep_me", "Name")
  pages <- list(
    shiny::fluidPage(input),
    shiny::navbarPage("Demo", shiny::tabPanel("Home", input)),
    bslib::page_sidebar(sidebar = bslib::sidebar(input), "Content"),
    bslib::page_navbar(bslib::nav_panel("Home", input)),
    bslib::page_fillable(input)
  )
  for (page in pages) {
    g <- glass(page)
    expect_identical(g, glass(g))
    rendered <- htmltools::renderTags(g)
    expect_match(as.character(rendered$html), 'id="keep_me"', fixed = TRUE)
    deps <- vapply(rendered$dependencies, function(d) d$name, character(1))
    expect_equal(sum(deps == "bootstrap"), 1)
    expect_equal(sum(deps == "shinyglass"), 1)
    expect_false(glass_inspect(page)$decorated)
  }
})

test_that("composition preserves branding and custom rules", {
  theme <- bslib::bs_theme(version = 5, primary = "#006747", base_font = "Georgia")
  theme <- bslib::bs_add_rules(theme, ".customer-rule {color: red}")
  g <- glass(theme)
  expect_identical(glass(g), g)
  expect_equal(bslib::bs_get_variables(g, c("primary", "font-family-base")),
               bslib::bs_get_variables(theme, c("primary", "font-family-base")))
  expect_match(sass::sass(g), "customer-rule")
  page <- shiny::fluidPage(theme = theme, "Hi")
  expect_true(glass_inspect(glass(page))$decorated)
  decorated <- shiny::fluidPage(theme = g)
  expect_identical(glass(decorated), decorated)
})

test_that("legacy pages keep their host theme", {
  old <- bslib::bs_theme(version = 3)
  expect_error(glass(old), "complete page")
  page <- shiny::fluidPage(theme = old, "Hi")
  expect_identical(glass_inspect(page)$strategy, "overlay")
  deps <- htmltools::renderTags(glass(page))$dependencies
  names <- vapply(deps, function(x) x$name, character(1))
  expect_equal(sum(names == "bootstrap"), 1)
  expect_true(startsWith(as.character(deps[[which(names == "bootstrap")]]$version), "3"))
  expect_true("shinyglass-overlay" %in% names)
})

test_that("UI factories defer rendering and resolve defaults", {
  f <- glass(function(request) shiny::fluidPage(request$text),
             config = list(preset = "light"), preset = "dark")
  out <- htmltools::renderTags(f(list(text = "local text")))
  expect_match(as.character(out$html), "local text")
  expect_error(glass(list()), "Expected")
  expect_error(glass(shiny::fluidPage(), "dark"), "named")
})
