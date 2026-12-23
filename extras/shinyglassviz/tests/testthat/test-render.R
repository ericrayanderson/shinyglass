test_that("modules read the page appearance without redrawing for glass intensity", {
  ink <- character()
  server <- function(input, output, session) {
    shiny::moduleServer("chart", function(input, output, session) {
      output$base <- render_glass_plot({
        ink <<- c(ink, graphics::par("fg"))
        graphics::plot(datasets::cars)
      }, width = 420, height = 260, alt = "Stopping distance by speed")
      output$fixed <- render_glass_plot(graphics::plot(datasets::cars),
        width = 420, height = 260, preset = "dark")
    })
  }
  shiny::testServer(server, {
    session$setInputs(glass_resolved_preset = "dark")
    dark <- output[["chart-base"]]
    fixed <- output[["chart-fixed"]]$src
    expect_true(nzchar(dark$src))
    expect_identical(dark$alt, "Stopping distance by speed")
    expect_gt(length(dark$coordmap$panels), 0)
    expect_identical(ink, "#F5F5F7")
    session$setInputs(glass_resolved_preset = "light")
    light <- output[["chart-base"]]
    expect_false(identical(light$src, dark$src))
    expect_identical(ink, c("#F5F5F7", "#1D1D1F"))
    expect_identical(output[["chart-fixed"]]$src, fixed)
    session$setInputs(glass_intensity = 0.25)
    expect_identical(output[["chart-base"]]$src, light$src)
    expect_length(ink, 2)
  })
})

test_that("expressions retain their evaluation environment and custom Shiny arguments", {
  server <- function(input, output, session) {
    e <- list2env(list(series = seq_len(7)), parent = environment())
    expr <- quote(graphics::plot(series))
    output$trend <- render_glass_plot(expr, env = e, quoted = TRUE,
      width = function() 420, height = 245, res = 88, bg = "white", surface = "clear",
      execOnResize = TRUE,
      alt = function() paste("Readings at", input$station))
  }
  shiny::testServer(server, {
    session$setInputs(station = "Pier")
    expect_equal(output$trend$alt, "Readings at Pier")
    expect_equal(output$trend$width, 420)
    expect_equal(output$trend$height, 245)
  })
})

test_that("coloring a ggplot keeps layer choices, scales and layout", {
  skip_if_not_installed("ggplot2")
  p <- ggplot2::ggplot(datasets::mtcars, ggplot2::aes(wt, mpg)) +
    ggplot2::geom_point(colour = "#CF0090") + ggplot2::theme(legend.position = "bottom")
  original <- p$theme
  dark <- .apply_colors(p, .plot_colors("dark", "opaque"))
  expect_identical(dark$theme$legend.position, "bottom")
  expect_identical(dark$theme$plot.background$fill, "#1C1C1E")
  expect_identical(p$theme, original)
  expect_identical(unique(ggplot2::ggplot_build(dark)$data[[1]]$colour), "#CF0090")
  server <- function(input, output, session) {
    output$points <- render_glass_plot(p, width = 440, height = 260)
  }
  shiny::testServer(server, {
    session$setInputs(glass_resolved_preset = "dark")
    dark <- output$points
    expect_gt(length(dark$coordmap$panels), 0)
    session$setInputs(glass_resolved_preset = "light")
    expect_false(identical(dark$src, output$points$src))
  })
})

test_that("base graphics defaults survive errors", {
  f <- tempfile(fileext = ".pdf")
  grDevices::pdf(f)
  on.exit({grDevices::dev.off(); unlink(f)})
  graphics::par(fg = "#1950A4", col = "#FFD600")
  before <- graphics::par(c("bg", "fg", "col", "col.axis", "col.lab", "col.sub", "col.main"))
  expect_error(.draw_plot(function() stop("no data"), .plot_colors("dark", "opaque")), "no data")
  expect_identical(graphics::par(names(before)), before)
})

test_that("dynamic document output settings reach the Shiny renderer", {
  plot <- render_glass_plot(graphics::plot(datasets::cars), outputArgs = list(width = "90%"))
  expect_identical(attr(plot, "outputArgs")$width, "90%")
})

test_that("bindCache distinguishes expressions and pinned appearances with the same key", {
  server <- function(input, output, session) {
    output$first <- shiny::bindCache(render_glass_plot(graphics::plot(1:4), preset = "light"),
                                     input$n, cache = "session")
    output$second <- shiny::bindCache(render_glass_plot(graphics::plot(4:1), preset = "light"),
                                      input$n, cache = "session")
    output$night <- shiny::bindCache(render_glass_plot(graphics::plot(1:4), preset = "dark"),
                                     input$n, cache = "session")
  }
  shiny::testServer(server, {
    session$setInputs(n = 1)
    expect_true(nzchar(output$first$src))
    expect_false(identical(output$first$src, output$second$src))
    expect_false(identical(output$first$src, output$night$src))
  })
})
