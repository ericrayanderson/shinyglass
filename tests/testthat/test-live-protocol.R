test_that("live R fields are covered by the installed protocol", {
  schema <- jsonlite::read_json(system.file("protocol.json", package = "shinyglass"))
  fields <- schema$properties
  expect_setequal(setdiff(names(formals(update_glass_theme)), "session"), names(fields))
  sent <- list()
  session <- list(sendCustomMessage = function(type, message) {
    sent[[length(sent) + 1L]] <<- list(type = type, data = message)
  })
  update_glass_theme(session)
  expect_length(sent, 0)
  update_glass_theme(
    session, primary = "purple", text_size = "larger", contrast = "more",
    transparency = "reduce", specular = FALSE, nav_morph = FALSE,
    intensity = 0, tokens = list(radius = "28px")
  )
  expect_length(sent, 1)
  expect_identical(sent[[1]]$type, "shinyglass")
  x <- sent[[1]]$data
  expect_equal(tolower(x$primary), "#af52de")
  expect_equal(x$tokens[["--glass-radius"]], "28px")
  expect_equal(x$intensity, 0)
  expect_false(x$nav_morph)
  expect_false(x$specular)
  expect_identical(x$contrast, "more")
  expect_identical(x$transparency, "reduce")
  expect_identical(x$text_size, "larger")
  for (field in names(fields)) {
    spec <- fields[[field]]
    if (identical(spec$type, "boolean") || length(spec$enum)) {
      args <- list(session = session)
      args[[field]] <- if (length(spec$enum)) "invalid-option" else "false"
      expect_error(do.call(update_glass_theme, args), info = field)
    }
  }
  expect_length(sent, 1)
})
