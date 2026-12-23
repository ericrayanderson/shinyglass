test_that("chart surfaces and hover backgrounds use the opaque paper token", {
  for (preset in c("light", "dark")) {
    paper <- .sg_token_packs[[preset]][["--glass-plot-panel"]]
    expect_match(paper, "^#[[:xdigit:]]{6}$")
    expect_identical(glass_plot_colors(preset, surface = "opaque")$paper, paper)
    plot <- plotly_glass(preset = preset, surface = "opaque")
    expect_identical(plot$paper_bgcolor, paper)
    expect_identical(plot$plot_bgcolor, paper)
    expect_identical(plot$hoverlabel$bgcolor, paper)
    expect_identical(plotly_glass(preset = preset)$paper_bgcolor, "rgba(0,0,0,0)")
  }
})

test_that("ggplot marks follow the theme and user choices are respected", {
  skip_if_not_installed("ggplot2")
  plot <- ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg))
  marks <- function(p) unique(ggplot2::ggplot_build(p)$data[[1L]]$colour)
  original <- marks(plot + ggplot2::geom_point())
  for (preset in c("light", "dark")) {
    pal <- glass_plot_colors(preset, surface = "opaque")
    theme <- theme_glass(preset, surface = "opaque", axis.title = ggplot2::element_blank())
    expect_true(inherits(theme$axis.title, "element_blank"))
    expect_identical(theme$plot.background$fill, pal$paper)
    expect_identical(theme$panel.background$fill, pal$paper)
    expect_identical(marks(plot + ggplot2::geom_point(colour = "#BB0044") + theme), "#BB0044")
    if (utils::packageVersion("ggplot2") >= "4.0.0") {
      expect_identical(toupper(marks(plot + ggplot2::geom_point() + theme)), toupper(pal$ink))
      expect_identical(toupper(marks(plot + ggplot2::geom_line() + theme)), toupper(pal$ink))
    }
  }
  expect_identical(marks(plot + ggplot2::geom_point()), original)
})

test_that("opaque exports cover a contrasting canvas while clear exports preserve it", {
  skip_if_not_installed("ggplot2")
  skip_if_not_installed("png")
  skip_if_not(capabilities("png"))
  # Exercise the default PNG backend, including Quartz on macOS, using
  # the same device selection as an ordinary PNG download.
  before <- grDevices::dev.list()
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
  path <- tempfile(fileext = ".png")
  on.exit(unlink(path), add = TRUE)
  render <- function(preset, surface) {
    grDevices::png(path, width = 340, height = 250, bg = "#FF00FF")
    on.exit(grDevices::dev.off())
    p <- ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg)) +
      ggplot2::geom_point() + theme_glass(preset, surface = surface)
    print(p)
  }
  canvas <- swatch("#FF00FF")
  for (preset in c("light", "dark")) {
    render(preset, "opaque")
    image <- png::readPNG(path)
    paper <- swatch(glass_plot_colors(preset, surface = "opaque")$paper)
    expect_false(identical(paper, canvas))
    expect_identical(image[1, 1, 1:3], paper)
    expect_identical(image[249, 339, 1:3], paper)
  }
  render("dark", "clear")
  expect_identical(png::readPNG(path)[1, 1, 1:3], canvas)
  expect_identical(grDevices::dev.list(), before)
})

test_that("plot surface control starts on the adaptive page default", {
  expect_identical(as.character(glass_plot_surface_input()),
                   as.character(glass_plot_surface_input(selected = "opaque")))
})
