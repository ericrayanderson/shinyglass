test_that("base and ggplot files have solid backgrounds and requested dimensions", {
  skip_if_not_installed("png")
  skip_if_not(capabilities("png"))
  # Quartz can apply a color profile when writing PNGs. Compare exact
  # samples drawn through the same device, including the canvas underneath.
  swatch <- function(color) {
    ref <- tempfile(fileext = ".png")
    on.exit(unlink(ref), add = TRUE)
    grDevices::png(ref, width = 120, height = 120, bg = color)
    tryCatch({
      graphics::par(mar = rep(0, 4))
      graphics::plot.new()
      graphics::rect(0, 0, 1, 1, col = color, border = NA)
    }, finally = grDevices::dev.off())
    png::readPNG(ref)[60, 60, 1:3]
  }
  night <- swatch("#1C1C1E")
  day <- swatch("#FFFFFF")
  expect_false(identical(day, night))
  a <- tempfile(fileext = ".PNG")
  b <- tempfile()
  on.exit(unlink(c(a, b)))
  save_glass_plot(a, graphics::plot(datasets::cars), preset = "dark", width = 4, height = 3, res = 96)
  image <- png::readPNG(a)
  expect_equal(dim(image)[1:2], c(288, 384))
  expect_identical(image[1, 1, 1:3], night)
  save_glass_plot(b, quote(graphics::plot(datasets::cars)), quoted = TRUE, format = "png")
  expect_identical(png::readPNG(b)[1, 1, 1:3], day)
  if (requireNamespace("ggplot2", quietly = TRUE)) {
    unlink(b)
    plot <- ggplot2::ggplot(datasets::mtcars, ggplot2::aes(wt, mpg)) + ggplot2::geom_point()
    save_glass_plot(b, plot, format = "png", preset = "dark")
    image <- png::readPNG(b)
    expect_identical(image[1, 1, 1:3], night)
  }
})

test_that("vector output is real and a second call cannot overwrite it", {
  pdf <- tempfile(fileext = ".pdf")
  svg <- tempfile(fileext = ".svg")
  on.exit(unlink(c(pdf, svg)))
  expect_identical(save_glass_plot(pdf, graphics::plot(datasets::cars)), pdf)
  expect_identical(readBin(pdf, "raw", 4), charToRaw("%PDF"))
  expect_error(save_glass_plot(pdf, stop("never")), "new file")
  if (capabilities("cairo")) {
    save_glass_plot(svg, graphics::plot(datasets::cars))
    expect_true(any(grepl("<svg", readLines(svg, warn = FALSE))))
  }
})

test_that("bad plot or bad settings leave no output and no extra open devices", {
  file <- tempfile()
  before <- grDevices::dev.list()
  expect_error(save_glass_plot(file, stop("not run")), "format")
  expect_error(save_glass_plot(file, NULL, width = Inf, format = "pdf"), "positive")
  expect_error(save_glass_plot(file, stop("broken plot"), format = "pdf"), "broken plot")
  expect_identical(grDevices::dev.list(), before)
  expect_false(file.exists(file))
})
