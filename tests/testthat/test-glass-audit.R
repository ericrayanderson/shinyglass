source_fixture <- function(code) {
  path <- tempfile(fileext = ".R")
  writeBin(charToRaw(enc2utf8(code)), path)
  path
}

test_that("preview and exclusive output preserve app source exactly", {
  for (statement in c("shinyApp", "shiny::shinyApp", "shiny :: shinyApp")) {
    code <- paste0("\ufeff# header\r\nstop('never run')\r\n",
                   "title='\u6c34';\tapp <- ", statement, "(\r\n",
                   "\tui, server) # shinyApp here is a comment")
    path <- source_fixture(code)
    expect <- sub(statement, "shinyglass::glass_app", code, fixed = TRUE)
    preview <- glass_migrate(path)
    expect_equal(preview$line, 3L)
    expect_identical(preview$after, strsplit(expect, "\r\n")[[1L]][3L])
    new <- tempfile(fileext = ".R")
    expect_identical(glass_migrate(path, new), preview)
    expect_identical(readBin(new, "raw", n = 200L), charToRaw(enc2utf8(expect)))
    expect_error(glass_migrate(path, new), "overwritten")
    expect_error(glass_migrate(path, path), "overwritten")
    expect_identical(readBin(path, "raw", n = 200L), charToRaw(enc2utf8(code)))
  }
})

test_that("only direct launchers are migrated", {
  for (code in c("", "quote(shinyApp(ui, server))", "other::shinyApp(a, b)",
                 "a$shinyApp(a, b)", "function() shinyApp(ui, server)",
                 "shinyApp <- function(...) NULL; shinyApp(ui, server)",
                 "if (TRUE) shinyApp(ui, server)", "x <- 'shinyApp(ui, server)'",
                 "# shinyApp(ui, server)", "shinyglass::glass_app(ui, server)")) {
    path <- source_fixture(code)
    expect_equal(nrow(glass_migrate(path)), 0L, info = code)
    expect_error(glass_migrate(path, tempfile(fileext = ".R")), "No direct")
  }
  expect_error(glass_migrate(source_fixture("shinyApp(); shinyApp()")), "Multiple")
  expect_error(glass_migrate(source_fixture("shinyApp(")))
  expect_error(glass_migrate(tempfile()), "existing")
})

test_that("app source audits use literal IDs and labels without executing code", {
  dir <- tempfile()
  dir.create(dir)
  on.exit(unlink(dir, recursive = TRUE))
  expect_error(glass_audit(dir), "No Shiny")
  writeLines(c("stop('never run')", "ui <- fluidPage(",
               "  textInput(inputId='x', label=NULL),",
               "  radioButtons('y', label=strong('Choice'), c('a','b')),",
               "  textInput(ns('x'), 'Name'),",
               "  plotOutput('x'))",
               "app = shiny::shinyApp(ui, server)"), file.path(dir, "app.R"))
  writeLines(c("updateTextInput(session, 'x')", "moduleServer('m', f)"),
             file.path(dir, "server.R"))
  report <- glass_audit(dir)
  expect_setequal(report$check, c("launcher", "moduleServer", "duplicate-id", "label"))
  expect_equal(report$line[report$check == "duplicate-id"], 6L)
  expect_equal(report$line[report$check == "label"], 3L)
  expect_equal(glass_migrate(dir)$line, 7L)
})

test_that("page audit finds duplicate tags without running factories", {
  ui <- shiny::fluidPage(shiny::textInput("name", "Name"), shiny::textOutput("name"))
  expect_true("duplicate-id" %in% glass_audit(ui)$check)
  expect_identical(glass_audit(function() stop("forced"))$check, "deferred")
  expect_identical(glass_audit(bslib::bs_theme(version = 5))$check, "theme")
})
