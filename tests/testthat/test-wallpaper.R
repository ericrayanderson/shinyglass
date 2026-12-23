test_that("generated meshes travel without using the global random stream", {
  set.seed(757)
  stream <- .Random.seed
  mesh <- glass_wallpaper(seed = 17)
  expect_identical(stream, .Random.seed)
  expect_equal(mesh$tokens[["--glass-mesh-at-1"]], "18% 5%")
  expect_equal(mesh$tokens[["--glass-mesh-at-3"]], "50% 92%")
  expect_identical(mesh, glass_wallpaper(seed = 17))
  expect_false(identical(mesh, glass_wallpaper(seed = 18)))
  th <- glass_theme(wallpaper = mesh, tokens = list("mesh-color-1" = "#123456"))
  deps <- sass::as_sass_layer(th)$html_deps
  head <- paste(vapply(deps, function(d) paste(d$head, collapse = ""), character(1)), collapse = "")
  expect_match(head, 'var scene="procedural"', fixed = TRUE)
  expect_match(head, "--glass-mesh-at-1:18% 5%", fixed = TRUE)
  expect_match(head, "--glass-mesh-color-1:#123456", fixed = TRUE)
  expect_true(all(c("daylight", "seasonal", "southern") %in% names(glass_scenes())))
})

test_that("photos start with a legibility wash and validated overrides", {
  wall <- glass_wallpaper("./lake.jpg", blur = 20, brightness = 0.8)
  expect_identical(wall$tokens[["--glass-wallpaper-blur"]], "20px")
  expect_identical(wall$tokens[["--glass-wallpaper-brightness"]], "0.8")
  expect_equal(glass_wallpaper('url("./lake.jpg")')$image, "./lake.jpg")
  expect_equal(glass_wallpaper("/lake.jpg")$tokens[["--glass-wallpaper-blur"]], "48px")
  for (img in c("plain.jpg", "//example.org/x", "javascript:void(0)",
                "./file\"quote", "./a\nx", "https://e.com/</script>")) {
    expect_error(glass_theme(wallpaper = img))
  }
  expect_error(glass_wallpaper(seed = 1.1))
  expect_error(glass_wallpaper(colors = c("red", "yellow", "black")))
  expect_error(glass_wallpaper(blur = -1))
  expect_error(glass_wallpaper(brightness = Inf))
})
