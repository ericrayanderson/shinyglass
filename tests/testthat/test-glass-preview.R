test_that("preview loads local helpers and assets in memory and preserves the launcher", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE), add = TRUE)
  dir.create(file.path(folder, "www"))
  dir.create(file.path(folder, "R"))
  writeLines("preview_word <- 'Lookout'", file.path(folder, "R", "helpers.R"))
  writeLines("stop('split app only')", file.path(folder, "global.R"))
  path <- file.path(folder, "app.R")
  code <- c(
    "ui <- function(req) shiny::fluidPage(shiny::textInput('x', preview_word))",
    "server <- function(input, output, session) {}",
    "app <- shiny::shinyApp(ui, server, options = list(height = 500),",
    "                      uiPattern = '/map', enableBookmarking = 'url')",
    "app"
  )
  writeLines(code, path)
  original <- list.files(folder, recursive = TRUE, all.files = TRUE)
  edit <- .sg_migration(folder)
  expect_true(.sg_returns_app(edit$parsed))
  app <- .sg_preview_app(edit$parsed, folder)
  expect_s3_class(app, "shiny.appobj")
  expect_identical(app$appOptions$bookmarkStore, "url")
  expect_identical(app$options$height, 500)
  expect_identical(normalizePath(app$staticPaths[["/"]]$path), normalizePath(file.path(folder, "www")))
  request <- list(REQUEST_METHOD = "GET", PATH_INFO = "/", QUERY_STRING = "")
  expect_null(app$httpHandler(request))
  request$PATH_INFO <- "/map"
  page <- app$httpHandler(request)$content
  expect_match(page, "Lookout")
  expect_match(page, "glassDesign='adaptive'", fixed = TRUE)
  expect_identical(list.files(folder, recursive = TRUE, all.files = TRUE), original)
  expect_identical(readLines(path), code)
  expect_false(exists("preview_word", globalenv(), inherits = FALSE))
})

test_that("preview rejects ambiguous code before execution and restores the directory on errors", {
  file <- tempfile(fileext = ".R")
  on.exit(unlink(file), add = TRUE)
  previous <- getwd()
  for (line in c("foo()", "app <- shinyApp(ui, server); runApp(app)",
                 "shinyApp(ui, server); shinyApp(ui, server)",
                 "z <- shinyApp(ui, server); app", "shinyglass::glass_app(ui, server)")) {
    writeLines(c("stop('never run')", line), file)
    expect_error(glass_preview(file), "No direct|End the preview|Multiple")
    expect_identical(getwd(), previous)
  }
  writeLines(c("stop('app startup error')", "shinyApp(ui, server)"), file)
  expect_error(glass_preview(file), "app startup error")
  expect_identical(getwd(), previous)
})

test_that("folder helpers accept app.r and guide split app users", {
  folder <- tempfile()
  dir.create(folder)
  on.exit(unlink(folder, recursive = TRUE), add = TRUE)
  previous <- setwd(folder)
  on.exit(setwd(previous), add = TRUE, after = FALSE)
  writeLines("ui <- shiny::fluidPage()", "ui.R")
  expect_error(glass_preview(), "ui.R")
  writeLines("shinyApp(ui, server)", "app.r")
  expect_equal(glass_migrate()$after, "shinyglass::glass_app(ui, server)")
  expect_true("launcher" %in% glass_audit()$check)
})
