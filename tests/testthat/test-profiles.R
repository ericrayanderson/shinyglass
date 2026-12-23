test_that("built-in profiles are portable and apply to existing pages", {
  expect_identical(.sg_profile_catalog()$choices$scene, as.list(names(glass_scenes())))
  for (name in names(glass_profiles())) {
    opts <- glass_profile(name)
    expect_identical(glass_import_profile(glass_export_profile(opts)), opts)
    expect_s3_class(glass_app(shiny::fluidPage("Test"), function(input, output) {},
                               config = opts), "shiny.appobj")
  }
  expect_identical(glass_profile("forest", primary = "#ff0066")$primary, "#ff0066")
  expect_identical(glass_profile("forest")$primary, "#006747")
  expect_null(glass_profile()$primary)
  path <- tempfile()
  look <- glass_profile("studio", motion = FALSE)
  glass_export_profile(look, file = path)
  expect_identical(glass_import_profile(file = path), look)
  expect_error(glass_import_profile("{}", file = path))
  unlink(path)
})

test_that("profile exchange only accepts explicit scalar appearance options", {
  expect_error(glass_profile("unknown"))
  expect_error(glass_profile("ocean", primary = "#123456\n"))
  expect_error(glass_export_profile(list(preset = "dark", preset = "light")))
  expect_error(glass_export_profile(list(intensity = Inf)))
  expect_error(glass_import_profile('{"version":2,"settings":{"motion":true}}'))
  expect_error(glass_import_profile('{"version":1,"settings":{"motion":true},"extra":1}'))
  expect_error(glass_import_profile(strrep(" ", 16385)))
  for (setting in c('"version":5', '"primary":"red"', '"density":"tiny"', '"motion":0',
                    '"motion":true,"motion":false', '"style":null', '"intensity":[0.5]',
                    '"intensity":true', '"persist":true', '"wallpaper":"photo.png"',
                    '"args":{}', '"tokens":{"x":"y"}', '"preset":"a"', '"design":"new"')) {
    expect_error(glass_import_profile(paste0('{"version":1,"settings":{', setting, '}}')))
  }
})
