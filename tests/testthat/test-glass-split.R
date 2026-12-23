test_that("a split migration only surrounds the returned page", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE))
  path <- file.path(folder, "ui.R")
  server <- file.path(folder, "server.r")
  writeLines("stop('the server must not run')", server)
  for (pair in list(
    c("fluidPage()", "shinyglass::glass(fluidPage())"),
    c("tagList(h1('A'))", "shinyglass::glass(tagList(h1('A')))"),
    c("htmltools::tagList()", "shinyglass::glass(htmltools::tagList())"),
    c("shiny::div('A')", "shinyglass::glass(shiny::div('A'))"),
    c("htmlTemplate('ui.html')", "shinyglass::glass(htmlTemplate('ui.html'))"),
    c("uiOutput('root')", "shinyglass::glass(uiOutput('root'))"),
    c("ui <- bslib::page_navbar()", "ui <- shinyglass::glass(bslib::page_navbar())"),
    c("ui = function(req) { page_fluid() }", "ui = shinyglass::glass(function(req) { page_fluid() })"),
    c("ui", "shinyglass::glass(ui)"),
    c("shinyUI(ui)", "shinyUI(shinyglass::glass(ui))"),
    c("shiny::shinyUI(ui = fluidPage())", "shiny::shinyUI(ui = shinyglass::glass(fluidPage()))"),
    c("bs4Dash::dashboardPage()", "shinyglass::glass(bs4Dash::dashboardPage())")
  )) {
    writeLines(c("stop('do not execute')", pair[1L]), path)
    preview <- glass_migrate(folder)
    expect_identical(preview$line, 2L)
    expect_identical(preview$before, pair[1L])
    expect_identical(preview$after, pair[2L])
    expect_identical(readLines(server), "stop('the server must not run')")
  }
  code <- paste0("\ufeff# app\r\nlabel <- '\u00c9t\u00e9';\tshiny::shinyUI(\r\n",
                 "\tshiny::fluidPage(\r\n\t\tlabel\r\n\t) # page\r\n) # end")
  bytes <- charToRaw(enc2utf8(code))
  writeBin(bytes, path)
  target <- file.path(folder, "proposed.R")
  preview <- glass_migrate(path, target)
  expect_identical(preview$line, c(3L, 5L))
  expect_identical(preview$after, c("\tshinyglass::glass(shiny::fluidPage(", "\t)) # page"))
  expected <- sub("\t) # page", "\t)) # page",
                  sub("shiny::fluidPage(", "shinyglass::glass(shiny::fluidPage(", code, fixed = TRUE),
                  fixed = TRUE)
  expect_identical(readBin(target, "raw", 1000), charToRaw(enc2utf8(expected)))
  expect_identical(readBin(path, "raw", 1000), bytes)
  expect_error(glass_migrate(path, server), "new .R file")
  expect_error(glass_migrate(path, path), "new .R file")
})

test_that("split migration declines uncertain pages and registrations before execution", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE))
  path <- file.path(folder, "ui.r")
  writeLines("function(input, output) {}", file.path(folder, "server.R"))
  for (page in c(
    "", "# comment", "foo::fluidPage()", "other::shinyUI(ui)",
    "shinyUI(ui = )", "shiny::shinyUI(NULL)", "shinyUI(nonsense = ui)",
    "shinyUI(ui); shinyUI(ui)", "shinyUI(ui); 1", "shinyUI <- identity; shinyUI(ui)",
    "fluidPage <- function() 1; fluidPage()", "quote(fluidPage())",
    "other::tagList()", "htmltools::fluidPage()", "div <- identity; div(ui)",
    "if (flag) fluidPage()", "shinyglass::glass(ui)", "fluidPage(theme = glass_theme())",
    "ui <- function() glass(fluidPage()); ui", "foo$ui <- fluidPage()"
  )) {
    writeLines(c("stop('do not execute')", page), path)
    expect_equal(nrow(glass_migrate(folder)), 0L, info = page)
    expect_error(glass_preview(folder), "No direct", info = page)
  }
  writeLines("shinyApp(ui, server)", file.path(folder, "app.R"))
  expect_error(glass_migrate(folder), "Both")
  expect_equal(glass_migrate(file.path(folder, "app.R"))$after, "shinyglass::glass_app(ui, server)")
})

test_that("a preview of a split template applies one overlay to the original UI", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE))
  writeLines("<main>{{ field }}</main>", file.path(folder, "page.html"))
  ui <- "htmltools::htmlTemplate('page.html', field = shiny::textInput('name', 'Station'))"
  writeLines(ui, file.path(folder, "ui.R"))
  writeLines("function(input, output) {}", file.path(folder, "server.R"))
  edit <- .sg_migration(folder)
  # glass_preview() runs the app from its own folder so that page.html
  # and other relative paths resolve as they would under shiny::runApp().
  previous <- setwd(folder)
  on.exit(setwd(previous), add = TRUE, after = FALSE)
  app <- .sg_preview_app(edit$parsed, folder, split = TRUE)
  request <- list(REQUEST_METHOD = "GET", PATH_INFO = "/", QUERY_STRING = "")
  html <- app$httpHandler(request)$content
  expect_match(html, 'id="name"', fixed = TRUE)
  expect_match(html, "shinyglass-overlay")
  expect_false(grepl("bootstrap-", html, fixed = TRUE))
  expect_identical(readLines(file.path(folder, "ui.R")), ui)
})

test_that("split previews share helpers and keep user environments and files intact", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE))
  folder <- normalizePath(folder)
  dir.create(file.path(folder, "www"))
  dir.create(file.path(folder, "R"))
  writeLines("sg_preview_global <- 'Pier'", file.path(folder, "global.R"))
  writeLines("place <- function() paste(sg_preview_global, 42)", file.path(folder, "R/route.R"))
  ui <- file.path(folder, "ui.R")
  server <- file.path(folder, "server.R")
  for (legacy in c(TRUE, FALSE)) {
    page <- "shiny::fluidPage(shiny::h1(place()), shiny::textOutput('where'))"
    func <- "function(input, output, session) {output$where <- shiny::renderText(place())}"
    writeLines(if (legacy) paste0("shiny::shinyUI(", page, ")") else paste("function(req)", page), ui)
    writeLines(if (legacy) paste0("shiny::shinyServer(", func, ")") else func, server)
    original <- list.files(folder, recursive = TRUE, all.files = TRUE)
    edit <- .sg_migration(folder)
    expect_true(edit$split)
    app <- .sg_preview_app(edit$parsed, folder, split = TRUE)
    expect_s3_class(app, "shiny.appobj")
    request <- list(REQUEST_METHOD = "GET", PATH_INFO = "/", QUERY_STRING = "")
    html <- app$httpHandler(request)$content
    expect_match(html, "Pier 42")
    expect_match(html, "glassDesign='adaptive'", fixed = TRUE)
    expect_identical(normalizePath(app$staticPaths[["/"]]$path), normalizePath(file.path(folder, "www")))
    shiny::testServer(app$serverFuncSource(), {
      expect_identical(output$where, "Pier 42")
    })
    expect_false(exists("sg_preview_global", globalenv(), inherits = FALSE))
    expect_identical(list.files(folder, recursive = TRUE, all.files = TRUE), original)
  }
  before <- getwd()
  writeLines("shinyServer(foo); shinyServer(bar)", server)
  expect_error(glass_preview(folder), "single shinyServer")
  writeLines("shiny::shinyServer(func = )", server)
  expect_error(glass_preview(folder), "single shinyServer")
  writeLines("stop('server startup')", server)
  expect_error(glass_preview(folder), "server startup")
  expect_identical(getwd(), before)
})

test_that("disabling helper autoload keeps global.R available to both scripts", {
  folder <- tempfile()
  dir.create(file.path(folder, "R"), recursive = TRUE)
  on.exit(unlink(folder, recursive = TRUE))
  previous <- options(shiny.autoload.r = FALSE)
  on.exit(options(previous), add = TRUE)
  writeLines("sg_trip <- 'Night train'", file.path(folder, "global.R"))
  writeLines("stop('do not autoload')", file.path(folder, "R", "helpers.R"))
  writeLines("shiny::fluidPage(sg_trip)", file.path(folder, "ui.R"))
  writeLines("function(input, output, session) output$trip <- shiny::renderText(sg_trip)",
             file.path(folder, "server.R"))
  edit <- .sg_migration(folder)
  app <- .sg_preview_app(edit$parsed, folder, split = TRUE)
  response <- app$httpHandler(list(REQUEST_METHOD = "GET", PATH_INFO = "/", QUERY_STRING = ""))
  expect_match(response$content, "Night train")
  shiny::testServer(app$serverFuncSource(), {
    expect_identical(output$trip, "Night train")
  })
  expect_false(exists("sg_trip", globalenv(), inherits = FALSE))
})
