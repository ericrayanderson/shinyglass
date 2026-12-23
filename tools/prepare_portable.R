# Render from an isolated project. No generated site or WebR binaries are shipped.
out <- file.path("frontend", "dist", "portable")
dir.create(out, recursive = TRUE, showWarnings = FALSE)
dir <- file.path(out, "formats")
dir.create(dir, showWarnings = FALSE)
stopifnot(all(file.copy("_extensions", dir, recursive = TRUE, overwrite = TRUE)))
sources <- list.files("inst/examples/quarto", full.names = TRUE)
stopifnot(all(file.copy(sources, dir, overwrite = TRUE)))
for (file in c("dashboard.qmd", "report.qmd")) {
  quarto::quarto_render(file.path(dir, file), quiet = TRUE)
}
shinylive::export("inst/examples/shinylive-glass", file.path(out, "live"), quiet = TRUE)
