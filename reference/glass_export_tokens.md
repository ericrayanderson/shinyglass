# Exchange design tokens as JSON

Export ordinary CSS values or a flat Tokens Studio object for Figma.
Import accepts either representation. The optional file must be local.
Only a single CSS value is allowed per token. Imported values may not
contain URLs or executable markup.

## Usage

``` r
glass_export_tokens(
  tokens = glass_token_pack(),
  file = NULL,
  format = c("css", "figma")
)

glass_import_tokens(text = NULL, file = NULL)
```

## Arguments

- tokens:

  Named list of CSS values.

- file:

  Optional output file for export, or input file for import.

- format:

  Plain CSS property names or Tokens Studio names.

- text:

  JSON string, as an alternative to a file.

## Value

JSON text for export, a named list for use with
[`glass_add_tokens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_add_tokens.md)
for import.

## Examples

``` r
text <- glass_export_tokens(list(blur = "24px", primary = "#006747"))
glass_import_tokens(text)
#> $`--glass-blur`
#> [1] "24px"
#> 
#> $`--glass-primary`
#> [1] "#006747"
#> 
```
