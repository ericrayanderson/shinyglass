test_that("an offline export keeps every renderer file beside its entry point", {
  page <- htmltools::tags$html(
    htmltools::tags$body(glass_lens("Station", image = "background.jpg"))
  )
  work <- tempfile()
  dir.create(work)
  on.exit(unlink(work, recursive = TRUE), add = TRUE)
  htmltools::save_html(page, file.path(work, "page.html"), libdir = "lib")
  files <- list.files(work, recursive = TRUE, full.names = TRUE)
  loader <- files[basename(files) == "glass-lens.js"]
  expect_length(loader, 1L)
  expect_true(file.exists(file.path(dirname(loader), "render.js")))
  expect_false(any(basename(files) == "shinyglass-react.js"))
})

test_that("client appearance settings reuse a compiled sheet while brands stay distinct", {
  css <- function(...) {
    deps <- bslib::bs_theme_dependencies(glass_theme(...))
    bootstrap <- Filter(function(d) identical(d$name, "bootstrap"), deps)[[1L]]
    file <- file.path(bootstrap$src$file, unlist(bootstrap$stylesheet)[1L])
    expect_true(file.exists(file))
    unname(tools::md5sum(file))
  }
  light <- css(preset = "light")
  expect_identical(light, css(preset = "dark", intensity = .2, controls = TRUE))
  expect_false(identical(light, css(primary = "#354938")))
})
