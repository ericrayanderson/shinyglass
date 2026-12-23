# Inspect a running app in the browser

Add an optional diagnostics button to a development UI. Open it to
inspect the active theme, browse computed CSS tokens, check a sample of
visible controls or measure frame intervals while using the app. The
button works without a server observer. Leave it out of the UI to omit
its scripts and styles.

## Usage

``` r
glass_diagnostics(label = "Inspect app")
```

## Arguments

- label:

  A nonempty label for the button.

## Value

A button with a shared HTML dependency.

## Details

The checks highlight possible problems for manual review. They do not
establish accessibility conformance. Text over images, gradients and
translucent surfaces need separate testing on rendered pixels. Frame
intervals include browser and device load. Server time is not measured.
Measurements run locally. A downloaded report contains summary counts,
appearance choices and timing statistics, with no input values, app
text, URLs, CSS values or element identifiers.

## See also

[`glass_audit()`](https://ericrayanderson.github.io/shinyglass/reference/glass_audit.md),
[`glass_inspect()`](https://ericrayanderson.github.io/shinyglass/reference/glass.md),
[`glass_css_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_css_tokens.md)

## Examples

``` r
ui <- shiny::fluidPage(glass_diagnostics(), shiny::textInput("city", "City"))
app <- glass_app(ui, function(input, output, session) {})
```
