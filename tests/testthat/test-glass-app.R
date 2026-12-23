test_that("one launch name preserves Shiny arguments, deferred UI and module IDs", {
  calls <- 0L
  ui <- function(request) {
    calls <<- calls + 1L
    shiny::fluidPage(shiny::textInput(shiny::NS("edit", "value"), request$title))
  }
  server <- function(input, output, session) {}
  on_start <- function() stop("not run during construction")
  opts <- list(height = 320, quiet = TRUE)
  app <- glass_app(ui, server, on_start, opts, "/view", "url", controls = TRUE)
  expect_s3_class(app, "shiny.appobj")
  expect_identical(app$serverFuncSource(), server)
  expect_identical(app$onStart, on_start)
  expect_identical(app$options, opts)
  expect_identical(app$appOptions$bookmarkStore, "url")
  req <- list(REQUEST_METHOD = "GET", PATH_INFO = "/", QUERY_STRING = "", title = "Original")
  expect_null(app$httpHandler(req))
  expect_identical(calls, 0L)
  req$PATH_INFO <- "/view"
  page <- app$httpHandler(req)$content
  expect_identical(calls, 1L)
  expect_match(page, "Original")
  expect_match(page, 'id="edit-value"', fixed = TRUE)
  expect_match(page, "glassDesign='adaptive'", fixed = TRUE)
  expect_match(page, "glassControls='true'", fixed = TRUE)
  expect_match(page, 'var p="auto"', fixed = TRUE)
})

test_that("Shiny routing and idempotence survive wrapping", {
  ui <- function(req) req$response
  attr(ui, "http_methods_supported") <- c("GET", "POST")
  wrapped <- glass(ui)
  expect_identical(attr(wrapped, "http_methods_supported"), c("GET", "POST"))
  expect_identical(glass(wrapped), wrapped)
  expect_null(wrapped(list()))
  response <- structure(list(status = 401), class = "httpResponse")
  expect_identical(wrapped(list(response = response)), response)
  expect_true(glass_inspect(glass(function() shiny::fluidPage())())$decorated)
  page <- htmltools::tagList(htmltools::tagList(shiny::fluidPage("Hello")))
  deps <- htmltools::renderTags(glass(page))$dependencies
  expect_equal(sum(vapply(deps, function(d) d$name == "shinyglass", logical(1))), 1)
  expect_equal(glass_inspect(shiny::fluidPage(theme = "brand.css"))$strategy, "overlay")
})

test_that("existing dashboard shells keep Bootstrap and AdminLTE", {
  # Exercise the host structure even when the optional dashboard packages
  # are absent from the library used to check the source tarball.
  for (version in c("3", "4")) {
    shell <- htmltools::tags$body(
      class = if (version == "3") "hold-transition skin-blue sidebar-mini" else "sidebar-mini",
      htmltools::tags$main(id = "panel", "Results")
    )
    bootstrap <- htmltools::htmlDependency(
      "bootstrap", paste0(version, ".0.0"), src = c(href = "legacy"), stylesheet = "host.css"
    )
    host <- htmltools::attachDependencies(htmltools::tagList(htmltools::tagList(shell)), bootstrap)
    expect_identical(glass_inspect(host)$bootstrap, version)
    expect_identical(glass_inspect(host)$strategy, "overlay")
    out <- htmltools::renderTags(glass(host))
    retained <- Filter(function(d) identical(d$name, "bootstrap"), out$dependencies)
    expect_length(retained, 1L)
    expect_identical(retained[[1L]]$stylesheet, "host.css")
    expect_match(as.character(out$html), 'id="panel"', fixed = TRUE)
  }
  for (pkg in c("shinydashboard", "shinydashboardPlus", "bs4Dash")) {
    if (!requireNamespace(pkg, quietly = TRUE)) next
    build <- function(name, ...) {
      host <- if (name %in% getNamespaceExports(pkg)) pkg else "shinydashboard"
      getExportedValue(host, name)(...)
    }
    page <- build("dashboardPage", build("dashboardHeader"), build("dashboardSidebar"),
                  build("dashboardBody", shiny::numericInput("num", "Sample", 3)))
    report <- glass_inspect(page)
    expect_identical(report$bootstrap, if (pkg == "bs4Dash") "4" else "3")
    expect_identical(report$strategy, "overlay")
    out <- htmltools::renderTags(glass(page))
    expect_match(as.character(out$html), 'id="num"', fixed = TRUE)
    names <- vapply(out$dependencies, function(x) x$name, character(1))
    expect_equal(sum(names == "bootstrap"), 1)
    expect_equal(sum(names == "shinyglass-overlay"), 1)
    expect_equal(sum(names == "shinyglass"), 1)
  }
})

test_that("automatic phone layout follows the design with an explicit opt-out", {
  scripts <- function(x) vapply(htmltools::renderTags(x)$dependencies, function(d) d$name,
                                character(1))
  expect_true("shinyglass-mobile" %in% scripts(glass(shiny::fluidPage())))
  expect_false("shinyglass-mobile" %in% scripts(glass(shiny::fluidPage(), mobile = FALSE)))
  expect_false("shinyglass-mobile" %in% scripts(glass(shiny::fluidPage(), design = "classic")))
  opt <- glass(bslib::page_fluid(glass_mobile(navigation = "inline")))
  expect_equal(sum(scripts(opt) == "shinyglass-mobile"), 1)
  expect_error(glass_theme(mobile = "FALSE"), "mobile")
})

test_that("the app preserves its author's page language", {
  for (page in list(shiny::fluidPage(lang = "fr"), bslib::page_fluid(lang = "de"))) {
    expect_identical(attr(glass(page), "lang"), attr(page, "lang"))
  }
})
