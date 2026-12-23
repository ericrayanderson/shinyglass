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

test_that("custom root tags and templates keep their original framework", {
  field <- shiny::textInput("name", "Name")
  pages <- list(
    htmltools::tags$main(field),
    htmltools::tagList(htmltools::tags$h1("Title"), field),
    htmltools::htmlTemplate(text_ = "<main>{{ field }}</main>", field = field)
  )
  for (ui in pages) {
    expect_identical(glass_inspect(ui)$strategy, "overlay")
    expect_false(glass_inspect(ui)$decorated)
    page <- glass(ui)
    expect_identical(glass(page), page)
    out <- htmltools::renderTags(page)
    expect_match(as.character(out$html), 'id="name"', fixed = TRUE)
    deps <- vapply(out$dependencies, function(d) d$name, character(1))
    expect_false("bootstrap" %in% deps)
    expect_equal(sum(deps == "shinyglass"), 1)
    expect_equal(sum(deps == "shinyglass-overlay"), 1)
    expect_error(glass(ui, strategy = "theme"), "No replaceable")
  }
  expect_error(glass(1L), "Expected a Shiny page")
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

test_that("design groups validate, merge and preserve the classic entry point", {
  cfg <- glass_config(appearance = list(design = "adaptive", controls = TRUE),
                      motion = list(motion = FALSE))
  preset <- function(t) {
    deps <- bslib::bs_theme_dependencies(t)
    Filter(function(d) d$name == "shinyglass-preset", deps)[[1]]$head
  }
  head <- preset(do.call(glass_theme, cfg))
  expect_match(head, "glassControls='true'", fixed = TRUE)
  expect_match(head, "glassDesign='adaptive'", fixed = TRUE)
  expect_match(head, "opaque", fixed = TRUE)
  expect_match(preset(glass_theme()), "glassDesign='adaptive'", fixed = TRUE)
  expect_identical(preset(glass_theme()), preset(glass_theme(design = "adaptive", preset = "auto")))
  classic <- preset(glass_theme(design = "classic", preset = "light"))
  expect_match(classic, "glassDesign='classic'", fixed = TRUE)
  expect_false(grepl("glass-page-controls", as.character(glass_page(title = "App"))))
  expect_error(glass_theme(controls = 1), "controls")
  expect_error(glass_theme(design = "wrong"))
  expect_error(glass_config(appearance = list(style = "clear"), style = "tinted"))
  expect_match(as.character(glass_surface("Hello", material = "plain")), "data-glass-no-refract")
})

test_that("live design updates send only validated changes", {
  sent <- NULL
  session <- list(sendCustomMessage = function(type, message) sent <<- message)
  update_glass_theme(session, design = "adaptive", density = "compact")
  expect_identical(sent, list(design = "adaptive", density = "compact"))
  expect_error(update_glass_theme(session, performance = "bogus"))
})

test_that("overlays keep one host Bootstrap and carry the shared controls", {
  for (version in c("3", "4")) {
    host <- shiny::fluidPage(theme = bslib::bs_theme(version = version),
                             shiny::textInput("project", "Project"))
    page <- glass(host, controls = TRUE, primary = "#00492c")
    deps <- htmltools::renderTags(page)$dependencies
    names <- vapply(deps, function(d) d$name, character(1))
    expect_equal(sum(names == "bootstrap"), 1L)
    expect_equal(sum(names == "shinyglass"), 1L)
    expect_true("shinyglass-mobile" %in% names)
    expect_match(deps[[which(names == "shinyglass-preset")]]$head, "glassControls='true'", fixed = TRUE)
    overlay <- deps[[which(names == "shinyglass-overlay")]]
    expect_match(overlay$head, paste0("sgBootstrap='", version, "'"), fixed = TRUE)
    expect_identical(glass(page), page)
  }
  # AdminLTE 2 can also use the sidebar-mini layout.
  body <- htmltools::tags$body(class = "skin-blue sidebar-mini")
  expect_identical(glass_inspect(body)$bootstrap, "3")
  expect_identical(glass_inspect(htmltools::tags$body(class = "sidebar-mini"))$bootstrap, "4")
})

test_that("static adds only external CSS and keeps the existing Bootstrap", {
  native <- shiny::fluidPage(shiny::textInput("city", "City", "Portland"))
  for (mode in c("auto", "light", "dark")) {
    page <- glass(native, strategy = "static", preset = mode)
    expect_identical(glass(page), page)
    rendered <- htmltools::renderTags(page)
    names <- vapply(rendered$dependencies, `[[`, "", "name")
    expect_equal(names[startsWith(names, "shinyglass")], "shinyglass-static")
    css <- rendered$dependencies[[match("shinyglass-static", names)]]
    expect_null(css$head)
    expect_null(css$script)
    files <- c("glass.css", if (mode != "auto") paste0(mode, ".css"))
    expect_identical(css$stylesheet, files)
    expect_true(all(file.exists(file.path(css$src$file, files))))
    expect_equal(sum(names == "bootstrap"), 1)
    expect_match(rendered$html, 'id="city"', fixed = TRUE)
    expect_true(glass_inspect(page)$decorated)
  }
  expect_false(glass_inspect(native)$decorated)
  expect_error(glass(native, strategy = "static", scene = "tahoe"), "only preset")
  expect_error(glass(bslib::bs_theme(), strategy = "static"), "complete page")
  factory <- glass(function(request) native, strategy = "static")
  expect_true(glass_inspect(factory(list()))$decorated)
  expect_s3_class(glass_app(native, function(input, output) {}, strategy = "static"), "shiny.appobj")
})
