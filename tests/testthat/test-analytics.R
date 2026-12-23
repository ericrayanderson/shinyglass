test_that("palette families have bounded sizes and consistent direction", {
  expect_identical(glass_palette(1), "#0072B2")
  expect_identical(glass_palette(3, "diverging")[2], "#F0F1F3")
  for (type in c("categorical", "accessible", "diverging", "sequential")) {
    x <- glass_palette(7, type, "dark")
    expect_equal(length(unique(x)), 7)
    expect_identical(glass_palette(7, type, "dark", reverse = TRUE), rev(x))
  }
  expect_error(glass_palette(9))
  expect_error(glass_palette(0))
  expect_identical(glass_map_options("leaflet")$className, "sg-map-popup")
  expect_identical(glass_map_options("mapgl", "dark")$text_color, "#f5f5f7")
})

test_that("ggplot scales build and widget themes use their native APIs", {
  skip_if_not_installed("ggplot2")
  p <- ggplot2::ggplot(mtcars, ggplot2::aes(wt, mpg, colour = factor(cyl))) +
    ggplot2::geom_point() + theme_glass() + scale_color_glass()
  expect_equal(length(unique(ggplot2::ggplot_build(p)$data[[1]]$colour)), 3)
  expect_true(inherits(scale_fill_glass(type = "sequential"), "ScaleContinuous"))
  if (requireNamespace("reactable", quietly = TRUE)) {
    expect_s3_class(reactable_theme_glass(), "reactableTheme")
  }
  if (requireNamespace("highcharter", quietly = TRUE)) {
    expect_s3_class(highcharter_glass(highcharter::highchart()), "highchart")
  }
  if (requireNamespace("echarts4r", quietly = TRUE)) {
    expect_s3_class(echarts4r_glass(echarts4r::e_charts(mtcars, wt)), "echarts4r")
  }
  if (requireNamespace("ggiraph", quietly = TRUE)) {
    expect_s3_class(ggiraph_glass(ggiraph::girafe(ggobj = p)), "girafe")
  }
})

test_that("brand ink meets a measured contrast threshold", {
  brand <- glass_brand("#007AFF")
  expect_gte(brand$ratio, 4.5)
  expect_identical(brand$on_primary, "#000000")
  expect_error(glass_brand("#eeeeee", "#777777", ratio = 21))
  skip_if_not_installed("png")
  path <- tempfile(fileext = ".png")
  logo <- array(1, c(10, 10, 3))
  logo[1:4, , 1:2] <- 0
  png::writePNG(logo, path)
  expect_identical(glass_brand(path)$primary, "#0000FF")
})

test_that("tokens round trip through both exchange formats", {
  x <- list("--glass-primary" = "#006747", "--glass-blur" = "28px")
  for (format in c("css", "figma")) {
    expect_identical(glass_import_tokens(glass_export_tokens(x, format = format)), x)
    pack <- glass_token_pack("dark")
    expect_equal(length(glass_import_tokens(glass_export_tokens(pack, format = format))), length(pack))
  }
  expect_error(glass_import_tokens('{"--glass-blur":"url(https://example.org)"}'))
  expect_error(glass_import_tokens('{"--x;":"bad"}'))
})
