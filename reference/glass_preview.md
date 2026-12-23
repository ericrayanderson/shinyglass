# Try glass on an existing app without editing it

Run this in the folder that contains your `app.R` or your `ui.R` and
`server.R` files. The preview applies the same edit as
[`glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md)
in memory and runs the result using
[`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html). Stop the
app as usual to return to the console. Restart the preview to pick up
edits. For a permanent change, use
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md)
in `app.R` or
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
at the end of `ui.R`.

## Usage

``` r
glass_preview(path = ".", ...)
```

## Arguments

- path:

  An app directory or a UTF-8 R file. Defaults to the current directory.

- ...:

  Options for
  [`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html), such
  as `port` and `launch.browser`. To try a theme setting, use
  `shinyglass.defaults` as described in
  [`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md).

## Value

The value returned by
[`shiny::runApp()`](https://rdrr.io/pkg/shiny/man/runApp.html) when the
app stops.

## Details

**Only run apps you trust.** This executes the app and its support
files, with their usual access to data and services. Previewing does not
write a copy or modify the source. The app can still write files or make
other changes of its own. Use
[`glass_migrate()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md)
to inspect the edit without running code.

A single file must return one direct `shinyApp(...)` or
`shiny::shinyApp(...)` call, optionally assigned to a name. Split apps
must return a recognized page, tag tree, template or UI function in
`ui.R` and a function in `server.R`. The preview shares `global.R` and
`R/` helpers between the two scripts, using a local environment for
`global.R`. It also serves `www/` assets. This preview is for local
development.

## Examples

``` r
if (interactive()) {
  path <- tempfile(fileext = ".R")
  glass_demo("maps", plain = TRUE, file = path)
  glass_preview(path)
  unlink(path)
}
```
