# Preview an existing app's adoption of glass

Change `shinyApp` to
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md)
to get started. The optional helpers here can help you check a larger
project. Neither runs the app, sources files, compiles a theme, or
evaluates a supplied UI function.

## Usage

``` r
glass_audit(x = ".")

glass_migrate(path = ".", output = NULL)
```

## Arguments

- x:

  A Shiny page, UI function, bslib theme, UTF-8 R file, or app directory
  containing `app.R`, `ui.R`, `server.R` or `global.R`. Defaults to the
  current directory.

- path:

  A UTF-8 R script, or a directory containing `app.R` or `ui.R`.
  Defaults to the current directory.

- output:

  Optional path to a new R file. An existing file is never overwritten.
  The default only previews the proposed change.

## Value

A data frame with review notes or proposed source lines.

## Details

`glass_audit()` accepts the same objects as
[`glass_inspect()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md)
or a path. For source files the report uses a syntax tree. It flags
common migration risks such as fixed overlays, custom CSS, unlabeled
inputs and repeated literal IDs. Conditional branches and module
namespaces can account for legitimate repetitions. Review the report in
the context of the running app.

`glass_migrate()` previews a single top-level `shinyApp(...)` or
`shiny::shinyApp(...)` call, optionally assigned to a name. It only
changes the function name. In a split app, it wraps the page returned by
`ui.R` in
[`glass()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md).
It recognizes standard Shiny, bslib and dashboard constructors, UI
functions and a final `ui` name, including an outer `shinyUI()`. Custom
launchers and already decorated pages need no automated edit. Use
[`glass_preview()`](https://ericrayanderson.github.io/shinyglass/reference/glass_preview.md)
to run a trusted app with the proposed change in memory.

## Examples

``` r
ui <- shiny::fluidPage(shiny::textInput("name", "Name"))
glass_audit(ui)
#>   source line severity check
#> 1     UI   NA     info theme
#>                                                    detail
#> 1 Apply glass() once. Check any Bootstrap 3-specific CSS.
path <- tempfile(fileext = ".R")
writeLines("shiny::shinyApp(ui, server)", path)
glass_migrate(path)
#>   line                      before                             after
#> 1    1 shiny::shinyApp(ui, server) shinyglass::glass_app(ui, server)
unlink(path)
```
