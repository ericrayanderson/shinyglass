#!/usr/bin/env Rscript
# Capture the three local-data examples as users see them, including their
# own fonts, controls, charts and theme settings. The GitHub API example
# is deliberately excluded to keep credentials and private data out.
capture_examples <- function() {
  arg <- grep("^--file=", commandArgs(), value = TRUE)
  here <- dirname(normalizePath(sub("^--file=", "", arg[[1]])))
  browser <- file.path(here, "browser")
  site <- file.path(dirname(dirname(here)), "pkgdown", "assets", "community")
  cases <- jsonlite::read_json(file.path(site, "examples.json"))
  apps <- vapply(cases, "[[", "", "app")
  expected <- with(
    expand.grid(apps, c(1280, 390), c("light", "dark")),
    paste0(Var1, "-", Var2, "-", Var3, ".png")
  )
  out <- tempfile("community-")
  dir.create(out)
  on.exit(unlink(out, recursive = TRUE), add = TRUE)
  cli <- file.path(browser, "node_modules", "@playwright", "test", "cli.js")
  if (!file.exists(cli)) stop("Run npm ci in inst/scripts/browser first.")
  processx::run(
    "node",
    c(cli, "test", "community.spec.js", "--workers=1", "--output", out),
    wd = browser, echo = TRUE,
    env = c("current", RUN_COMMUNITY = "1", GLASS_BROWSERS = "chromium")
  )
  paths <- list.files(out, recursive = TRUE, full.names = TRUE, pattern = "[.]png$")
  paths <- paths[basename(paths) %in% expected]
  if (!identical(sort(basename(paths)), sort(expected))) {
    stop("Missing or duplicate screenshots. No images were updated.")
  }
  images <- file.path(site, "images")
  dir.create(images, showWarnings = FALSE)
  if (!all(file.copy(paths, images, overwrite = TRUE))) {
    stop("Some screenshots could not be saved to ", images)
  }
  message("Saved ", length(paths), " screenshots to ", images)
}

capture_examples()
