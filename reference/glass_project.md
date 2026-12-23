# Create an editable project or add home screen assets

Use `glass_project()` in a new folder for a runnable app. The RStudio
New Project wizard can create the same files. To style an existing app
simply change the last line to
[`glass_app()`](https://ericrayanderson.github.io/shinyglass/reference/glass_app.md).
No template is required.

## Usage

``` r
glass_project(path, template = c("starter", "mobile", "dashboard", "desktop"))

glass_install_files(path = "www", name = "Shiny app", short_name = name)
```

## Arguments

- path:

  Project folder or, for `glass_install_files()`, the folder served at
  the app root. Existing files are never overwritten.

- template:

  A forecast app, an installable hike planner, a dashboard or a desktop
  field guide.

- name:

  Name shown by the device when installing the app.

- short_name:

  Abbreviated name for the home screen.

## Value

The project directory or paths of the generated assets, invisibly.

## Details

For home screen installation in an existing app, run
`glass_install_files("www", "My app")` once from the app directory and
include `glass_mobile(installable = TRUE)` on the page. Serve the app
over HTTPS with a trailing slash. Replace the generated icons with your
own PNG files of the same sizes if desired. A running Shiny server and a
connection are still needed. The service worker provides a reconnect
page and never stores application responses.

## Examples

``` r
project <- tempfile("hikes-")
glass_project(project, "mobile")
list.files(project)
#> [1] "app.R" "www"  
unlink(project, recursive = TRUE)
```
