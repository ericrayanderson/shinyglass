#' HTML dependency for the shinyreact components
#'
#' [shinyreact::page_react()] serves `www/ui.js` as an ES module. The
#' matching shinyglass module is `inst/js/shinyglass-react.js`.
#'
#' Each named export is also available on `window.shinyglass`.
#'
#' * Use `GlassPage`, `GlassMain` and `GlassSidebar` for page layout.
#' * Group content with `GlassSurface`, `GlassCard` and `GlassStack`.
#' * Set type with `GlassTitle` and `GlassMuted`.
#' * Add actions with `GlassButton`, `GlassRange` and `GlassIntensitySlider`.
#' * Read the active theme with the `useGlassTheme` hook.
#'
#' The hook exposes the accessibility preferences for motion, contrast,
#' transparency and forced colors. It also reports the current settings
#' for materials, motion, navigation and icons. For example, check
#' `reducedMotion` before animating a custom control.
#' In a function component, read just the fields you need.
#'
#' ```js
#' const {
#'   mode, preset, scene, material, intensity,
#'   reducedTransparency, increasedContrast, forcedColors, reducedMotion,
#'   refraction, refractionSupport, morph, press,
#'   scrollEdge, minimizeTabs, iconStyle, floatingSidebar
#' } = window.shinyglass.useGlassTheme()
#' ```
#'
#' Components share the React instance at `window.shinyreact.React`.
#' Their classes, such as `.glass-page` and `.glass-surface`, use
#' the color, blur and radius values defined by [glass_theme()].
#'
#' With [glass_page_react()], the theme loads before the app module.
#' The app can read `window.shinyglass` at the top of `www/ui.js`.
#'
#' Use [glass_theme_dependencies()] to include the same module on
#' a [shinyreact::page_react_html()] page. Classic Shiny pages using
#' [glass_theme()] skip the React module.
#'
#' The R package serves this module at a versioned URL. Use the global
#' variable in `www/ui.js` to keep the same code across package versions. The
#' standalone npm package distributes the CSS for static sites.
#'
#' @return An [htmltools::htmlDependency()].
#'
#' @seealso [glass_page_react()], [glass_theme_dependencies()]
#'
#' @examples
#' dep <- glass_react_dependency()
#' dep$name
#'
#' @family shinyreact glass
#' @export
glass_react_dependency <- function() {
  src <- system.file("js", "min", package = "shinyglass")
  js <- file.path(src, "shinyglass-react.js")
  if (!nzchar(src) || !file.exists(js)) {
    stop(
      "shinyglass-react.js was not found. Reinstall shinyglass so system.file(\"js/min/shinyglass-react.js\", package = \"shinyglass\") exists.",
      call. = FALSE
    )
  }
  htmltools::htmlDependency(
    name = "shinyglass-react",
    version = as.character(utils::packageVersion("shinyglass")),
    src = c(file = src),
    script = list(src = "shinyglass-react.js", type = "module"),
    all_files = FALSE
  )
}

#' Liquid Glass page for a shinyreact client
#'
#' [shinyreact::page_react()] emits no body HTML and, unless you pass a
#' `theme`, serves **no Bootstrap**. [glass_theme()] is a [bslib::bs_theme()],
#' so the supported call is `page_react(theme = glass_theme())`. Passing the
#' theme as an unnamed argument does not set that parameter: shinyreact then
#' suppresses the Bootstrap dependency, which is also where the compiled glass
#' CSS lives, and the page keeps the JS without the look.
#'
#' [glass_page_react()] is that call, plus [glass_react_dependency()]. The
#' React client still owns the DOM. Build it from `GlassPage`, `GlassSidebar`,
#' `GlassSurface` / `GlassCard`, and `GlassButton` on `window.shinyglass`.
#' `useGlassTheme()` tracks the live mode (`light` / `dark` / `auto`), the
#' resolved preset, scene, material, and intensity, plus refraction, morph,
#' press, scroll edge, tab minimize, icon style, and floating sidebar, and
#' whether Reduce Transparency, Increase Contrast, reduced motion, or forced
#' colors are active. Its setters call `window.shinyglass.setPreset()` and
#' the other mutators, including `setRefraction()` and `setIconStyle()`.
#' `GlassIntensitySlider` runs from Ultra Clear to Tinted and defaults to
#' `0.5`. `setMaterial("clear")` is deprecated and maps to intensity `0.12`.
#' Wallpaper, type, and `--glass-*` tokens apply to the document. Those
#' component classes are what pick up Liquid Glass. Do not set panel or text
#' colors in the client's own CSS.
#'
#' Shadow roots inherit the `--glass-*` values. To add the surface class
#' inside a shadow tree, call this from the component that created it.
#'
#' ```js
#' window.shinyglass.adoptShadow(shadowRoot)
#' ```
#'
#' For [shinyreact::page_react_html()], pass
#' [glass_theme_dependencies()] as `extra_deps`. That helper does not need
#' shinyreact. It includes the React module.
#'
#' @param ... Passed to [shinyreact::page_react()] (`src_dir`, `title`,
#'   `lang`, and so on). Do not pass `theme` here.
#' @param theme A [glass_theme()] (or other [bslib::bs_theme()]). Defaults to
#'   [glass_theme()].
#'
#' @return UI suitable for `shinyApp(ui = ...)`.
#'
#' @seealso [glass_theme()], [glass_theme_dependencies()],
#'   [glass_react_dependency()]
#'
#' @examples
#' if (interactive() && requireNamespace("shinyreact", quietly = TRUE)) {
#'   # App directory must contain www/ui.js. See the shipped example:
#'   # system.file("examples/shinyreact-glass", package = "shinyglass")
#'   ui <- glass_page_react(theme = glass_theme(preset = "auto", scene = "tahoe"))
#' }
#'
#' @concept glass themes
#' @family shinyreact glass
#' @export
glass_page_react <- function(..., theme = NULL) {
  if (!requireNamespace("shinyreact", quietly = TRUE)) {
    stop(
      "Package \"shinyreact\" is required for glass_page_react(). ",
      "Install it with install.packages(\"shinyreact\").",
      call. = FALSE
    )
  }
  if (is.null(theme)) {
    theme <- glass_theme()
  } else if (!inherits(theme, "bs_theme")) {
    stop(
      "`theme` must be a glass_theme() or bslib::bs_theme() object, passed by name. ",
      "Example: glass_page_react(theme = glass_theme(preset = \"auto\")). ",
      "An unnamed theme is dropped and the glass CSS does not load.",
      call. = FALSE
    )
  }
  # Theme dependencies render before www/ui.js. The React module has to be
  # in that list, not in `...`, or the app module runs first.
  theme <- bslib::bs_bundle(
    theme,
    sass::sass_layer(html = glass_react_dependency())
  )
  shinyreact::page_react(..., theme = theme)
}

#' HTML dependencies for a glass theme
#'
#' Use this for a page that accepts extra dependencies but has no
#' `theme` argument. The helper calls [bslib::bs_theme_dependencies()]
#' on the theme and adds [glass_react_dependency()] to the result.
#'
#' ```r
#' shinyreact::page_react_html(
#'   extra_deps = glass_theme_dependencies()
#' )
#' ```
#'
#' [glass_page_react()] is the easier entry for [shinyreact::page_react()].
#'
#' @param theme A [glass_theme()] (or other [bslib::bs_theme()]). Defaults to
#'   [glass_theme()].
#'
#' @return A list of [htmltools::htmlDependency()] objects (Bootstrap 5, the
#'   compiled glass rules, the preset head script, `shiny-glass.js`, and
#'   `shinyglass-react.js`).
#'
#' @seealso [glass_page_react()], [glass_theme()], [glass_react_dependency()]
#'
#' @examples
#' deps <- glass_theme_dependencies(glass_theme(preset = "dark"))
#'
#' @concept glass themes
#' @family shinyreact glass
#' @export
glass_theme_dependencies <- function(theme = glass_theme()) {
  if (!inherits(theme, "bs_theme")) {
    stop(
      "`theme` must be a glass_theme() or bslib::bs_theme() object, passed by name. ",
      "Example: glass_page_react(theme = glass_theme(preset = \"auto\")). ",
      "An unnamed theme is dropped and the glass CSS does not load.",
      call. = FALSE
    )
  }
  c(
    bslib::bs_theme_dependencies(theme),
    list(glass_react_dependency())
  )
}
