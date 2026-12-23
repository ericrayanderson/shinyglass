# Working with bslib

The theme is a Sass bundle. Use existing bslib pages, layout containers,
navsets, cards, value boxes and sidebar input bindings. The browser handles
appearance changes that do not require a stylesheet rebuild.

```r
brand <- bslib::bs_theme(
  version = 5, primary = "#30548f", base_font = "Georgia",
  "btn-font-weight" = 550
)
theme <- shinyglass::glass(brand)
theme <- bslib::bs_theme_update(theme, primary = "#9e305e")
```

The same update works with `session$setCurrentTheme()` and
`session$getCurrentTheme()` on a themed page. For a change to intensity,
motion, accent, or scene alone, use `update_glass_theme()` instead of
recompiling Bootstrap. The browser tracks the compiled primary in a separate
variable, so unrelated stylesheet changes leave local settings alone.

Pass Bootstrap overrides through `glass_theme(...)`. Explicit options win
over the default list. Dependent Sass expressions run in the declarations
layer after Bootstrap variables exist. A supplied bslib theme keeps its
own typography, spacers, and color pair in its matching mode. bslib derives
the body ink from its neutral scale. Use a literal `"body-color"` Sass
override for an exact value. Avoid mixing `bg` and `"body-bg"`.

## Upstream integration opportunities

1. bslib can rebuild a theme and drop user-defined attributes. A public
   `has_dependency(theme, name)` query would help downstream theme authors.
   The current implementation uses `sass::as_sass_layer()` to inspect the
   dependency list without compiling CSS. See `tests/testthat/test-bslib.R`.
2. Shiny resolves page dependencies at render time. A supported API for
   replacing the Bootstrap dependency of a constructed page would remove
   the need to recognize the installed `bootstrapLib()` factory. An unknown
   function must stay unevaluated. See `R/adoption.R`.
3. A documented browser event after a bslib stylesheet swap would let themes
   update dependent runtime tokens without observing the document head.
   The replacement test in `inst/scripts/browser/bslib.spec.js` is a small
   reproduction.

These are local proposals for discussion. The package has no dependency on
an upstream change. Main CI exercises the current release and a separate
job checks older bslib bundles.
