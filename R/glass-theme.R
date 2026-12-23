#' Liquid Glass theme for 'shiny'
#'
#' Create a [bslib::bs_theme()] styled with a Liquid Glass look: translucent
#' surfaces, backdrop blur, soft depth, and system typography. Pass the result
#' to `theme =` on `fluidPage()`, `navbarPage()`, `bslib::page_sidebar()`, or
#' any other page function that accepts a bslib theme. For a
#' [shinyreact](https://posit-dev.github.io/shinyreact/r/) client, use
#' [glass_page_react()] so the theme is passed as `theme` (an unnamed theme
#' is not enough: shinyreact would suppress Bootstrap and drop this CSS).
#'
#' Light and dark surface tokens are compiled into dual CSS custom-property
#' packs. Switching `preset` at runtime (via [update_glass_theme()] or
#' `preset = "auto"`) updates `document.documentElement.dataset.glassPreset`
#' without recompiling Sass or reloading the page. Accent color can also be
#' updated live with [update_glass_theme()] `primary=` (CSS variables).
#'
#' @param preset `"light"`, `"dark"`, or `"auto"`. The default `"auto"` follows
#'   `prefers-color-scheme` and updates when the OS theme changes.
#' @param primary Accent color for buttons, links, and focus rings.
#'   Defaults to system blue (`#007AFF`).
#' @param blur Backdrop blur radius in pixels. Default `36` matches the
#'   iOS 27 diffusion-first material.
#' @param saturation Backdrop saturation percentage. Default `200`.
#' @param radius Default border radius for glass surfaces (CSS length).
#'   Prefer larger concentric radii (default `1.5rem`).
#' @param material `"regular"` (adaptive, most UI). `"clear"` is deprecated
#'   and maps to a low `intensity` (`0.12`) when `intensity` is omitted, so
#'   older apps stay clearer than the midpoint. Prefer `intensity`.
#' @param plot_surface `"clear"` (classic design) keeps plot/table hosts translucent
#'   so wallpaper shows through. `"opaque"` (default) densifies `.shiny-plot-output`,
#'   plotly, gt, and DT hosts (~94% panel fill, readable ink) while leaving
#'   nav and controls on Liquid Glass. Also available as the CSS class
#'   `.glass-plot-surface-opaque` on a host or ancestor.
#' @param intensity Liquid Glass intensity from `0` (Ultra Clear) to `1`
#'   (Tinted), matching iOS 27 Settings -> Appearance -> Liquid Glass.
#'   Default `0.5` (Apple's midpoint). The web cannot read the OS slider; use
#'   [glass_intensity_slider()] for the in-app control. Reduce Transparency
#'   and Increase Contrast override the painted glass.
#' @param tint Logical. Content-aware ambient tint from plots and images.
#'   Default `TRUE`.
#' @param specular Top and bottom specular highlights. `FALSE` hides the
#'   highlights, including the pointer sheen (see `pointer_specular`).
#' @param nav_morph Logical. Compact navbar on scroll down; expand on scroll
#'   up. Default `TRUE`.
#' @param ambient_motion Logical. Animate the decorative ambient sheen.
#'   Default `TRUE`. Set `FALSE` to keep static glass surfaces. OS
#'   reduced-motion settings take priority.
#' @param persist Remember preset, intensity, accent, material, plot surface,
#'   and scene in `localStorage` for this app path. Default `FALSE` (opt in).
#'   Set to `TRUE` to restore preferences on the next visit.
#' @param scene Wallpaper scene id from [glass_scenes()] (`"default"`,
#'   `"tahoe"`, `"dusk"`, `"mesh"`, `"aurora"`, `"harbor"`, `"grove"`).
#' @param wallpaper Optional image URL painted as a frosted photo behind the
#'   glass (https, data URI, or site-relative path). Photos are blurred and
#'   washed so body ink stays above the contrast floor (see [glass_css_tokens()]).
#' @param flatten `TRUE` starts in print/export flatten mode (no backdrop
#'   blur). See [glass_flatten()].
#' @param tokens Named list of public CSS token overrides (see
#'   [glass_css_tokens()] / [glass_add_tokens()]).
#' @param refraction `TRUE` (default) bends the backdrop through a convex
#'   squircle lens in Chromium (`backdrop-filter: url()` plus an SVG
#'   displacement map, index of refraction about 1.5). Safari and Firefox
#'   keep the blur and tint. Reduced transparency, increased contrast,
#'   forced colors, and flatten mode turn the lens off.
#' @param morph `TRUE` (default) springs an active indicator between items
#'   in the same group (nav pills, tabs, button groups, the theme toggle)
#'   and scales menus and popovers out of their trigger. Click targets stay
#'   on the original controls.
#' @param press `TRUE` (default) scales and slightly rotates glass buttons
#'   and nav links while pressed, then springs back. Reduced motion skips it.
#' @param scroll_edge `TRUE` (default) lays a uniform toolbar backing and
#'   edge fade over floating bars while content scrolls underneath.
#' @param minimize_tabs `TRUE` (default) shrinks top and bottom tab bars and
#'   nav pills while scrolling down, and expands them on scroll up or
#'   interaction. Reduced motion keeps them full size.
#' @param icon_style `"clear"` (default) paints icons in nav bars, tab bars,
#'   and non-primary buttons as monochrome glass ink: `#1d1d1f` in light mode
#'   (a white glyph would fail the contrast floor) and near-white in dark
#'   mode. `"color"` leaves author colors. `"all"` also restyles icons
#'   inside cards, still skipping solid accent buttons.
#' @param floating_sidebar `FALSE` (default). `TRUE` detaches bslib and
#'   `.glass-sidebar` panels into a rounded glass card with margin (iPadOS 26
#'   style). Off by default so existing layouts keep their docked sidebar.
#' @param pointer_specular `TRUE` (default) moves the specular highlight to
#'   follow the mouse while it hovers a glass surface (cards, value boxes,
#'   the navbar, menus, buttons). Updates are throttled to about 30 frames a
#'   second and pause while the page is hidden. Touch screens, pens without
#'   hover, and reduced motion keep the static highlight.
#' @param nav_pill `TRUE` (default) turns the compact navbar into a rounded
#'   glass pill on wide screens while scrolling down (needs `nav_morph`). It
#'   returns to full width on scroll up.
#' @param style `"default"`, `"clear"`, or `"tinted"`. Sets the starting
#'   `intensity` when `intensity` is not given (`"clear"` is `0.12`,
#'   `"tinted"` is `1`) and marks the page with `data-glass-style`.
#'   `"tinted"` is the most readable option and passes the contrast audit.
#' @param motion `TRUE` (default). `FALSE` is one switch that turns off all
#'   motion effects: `ambient_motion`, `morph`, `press`, `nav_morph`,
#'   `minimize_tabs`, `pointer_specular`, and `nav_pill`.
#' @param font `"matched"` (default) or `"system"`. Apple devices always use
#'   the system font (SF Pro). `"matched"` adds a bundled, locally served copy
#'   of Inter (SIL Open Font License) as the next choice, so Windows, Linux,
#'   and Android get a close match instead of Segoe UI or Roboto. Inter is
#'   tuned with optical sizing and rounded punctuation. `"system"` skips the
#'   bundled font.
#' @param design Use adaptive content surfaces (default), classic glass or minimal styling.
#' @param controls Add a client-side appearance button. With `persist = TRUE`
#'   choices are saved per app in the current browser.
#' @param density Component spacing. Auto keeps touch targets comfortable.
#' @param performance Choose automatic, full or light rendering.
#' @param mobile At phone widths, adapt simple navigation and collapsible
#'   sidebars. Enabled by default with the adaptive design. Set to `FALSE` to
#'   retain the original layout or use [glass_mobile()] to customize it.
#' @param .base An existing Bootstrap 5 theme. Prefer [glass()] for composition.
#' @param ... Additional arguments forwarded to [bslib::bs_theme()].
#'
#' @return A [bslib::bs_theme()] object suitable for 'shiny' page functions.
#'
#' @examples
#' theme <- glass_theme()
#' opaque <- glass_theme(
#'   plot_surface = "opaque",
#'   scene = "aurora",
#'   tokens = list(blur = "28px")
#' )
#'
#' if (interactive()) {
#'   library(shiny)
#'
#'   ui <- fluidPage(
#'     theme = glass_theme(preset = "auto"),
#'     titlePanel("Liquid Glass"),
#'     glass_theme_toggle(),
#'     selectInput("color", "Color", c("Blue", "Purple", "Orange")),
#'     plotOutput("plot")
#'   )
#'
#'   server <- function(input, output, session) {
#'     # Client onclick already switches; keep session in sync:
#'     observe_glass_theme_toggle(input, session)
#'   }
#'
#'   shinyApp(ui, server)
#' }
#'
#' @seealso [shinyglass], [glass_page()], [update_glass_theme()],
#'   [glass_intensity_slider()], [glass_flatten()]
#' @family glass themes
#' @export
glass_theme <- function(
    preset = c("auto", "light", "dark"),
    primary = "#007AFF",
    blur = 36,
    saturation = 200,
    radius = "1.5rem",
    material = c("regular", "clear"),
    plot_surface = c("clear", "opaque"),
    intensity = 0.5,
    tint = TRUE,
    specular = TRUE,
    nav_morph = TRUE,
    ambient_motion = TRUE,
    persist = FALSE,
    scene = c("default", "tahoe", "dusk", "mesh", "aurora", "harbor", "grove"),
    wallpaper = NULL,
    flatten = FALSE,
    tokens = NULL,
    refraction = TRUE,
    morph = TRUE,
    press = TRUE,
    scroll_edge = TRUE,
    minimize_tabs = TRUE,
    icon_style = c("clear", "color", "all"),
    floating_sidebar = FALSE,
    pointer_specular = TRUE,
    nav_pill = TRUE,
    style = c("default", "clear", "tinted"),
    motion = TRUE,
    font = c("matched", "system"),
    ..., .base = NULL,
    design = c("adaptive", "classic", "minimal"),
    controls = FALSE, density = c("auto", "compact", "comfortable"),
    performance = c("auto", "full", "light"), mobile = design == "adaptive") {
  design <- match.arg(design)
  density <- match.arg(density)
  performance <- match.arg(performance)
  .glass_assert_flag(controls, "controls")
  .glass_assert_flag(mobile, "mobile")
  if (design != "classic" && missing(plot_surface)) plot_surface <- "opaque"
  overrides <- .glass_merge(list(), list(...))
  if (!is.null(overrides$version) && !identical(as.character(overrides$version), "5")) {
    stop("This theme requires Bootstrap 5. Use glass(page) for legacy pages.", call. = FALSE)
  }
  overrides$version <- NULL
  if (missing(font) && any(c("base_font", "font-family-sans-serif", "font-family-base", "brand") %in%
                           names(overrides))) font <- "system"
  if (!is.null(.base)) {
    if (!bslib::is_bs_theme(.base) || bslib::theme_version(.base) != "5") {
      stop(".base must be a Bootstrap 5 bslib theme.")
    }
    if (missing(primary)) primary <- unname(bslib::bs_get_variables(.base, "primary")[[1]])
    if (missing(font)) font <- "system"
  }
  preset <- match.arg(preset)
  style <- match.arg(style)
  font <- match.arg(font)
  if (missing(intensity) && !identical(material, "clear")) {
    intensity <- .glass_style_intensity(style, intensity)
  }
  .glass_assert_flags(pointer_specular = pointer_specular, nav_pill = nav_pill, motion = motion)
  if (!isTRUE(motion)) {
    ambient_motion <- FALSE
    morph <- FALSE
    press <- FALSE
    nav_morph <- FALSE
    minimize_tabs <- FALSE
    pointer_specular <- FALSE
    nav_pill <- FALSE
  }
  material <- match.arg(material)
  if (identical(material, "clear")) {
    .glass_deprecate_material_clear()
    if (missing(intensity)) {
      intensity <- .glass_clear_material_intensity()
    }
  }
  plot_surface <- match.arg(plot_surface)
  scene <- .glass_normalize_scene(scene)
  intensity <- .glass_normalize_intensity(intensity)
  .glass_assert_flags(
    tint = tint,
    specular = specular,
    nav_morph = nav_morph,
    ambient_motion = ambient_motion,
    persist = persist,
    flatten = flatten,
    refraction = refraction,
    morph = morph,
    press = press,
    scroll_edge = scroll_edge,
    minimize_tabs = minimize_tabs,
    floating_sidebar = floating_sidebar
  )
  icon_style <- match.arg(icon_style)
  primary <- .glass_normalize_color(primary)
  wallpaper <- .glass_normalize_wallpaper(wallpaper)
  user_tokens <- .glass_normalize_token_list(tokens)

  # Sass still needs a single pack of $glass-* defaults at compile time.
  # Runtime light/dark comes from dual CSS variable packs in glass.scss.
  # Always use the Bootstrap base (not darkly) so switching preset does not
  # fight Bootswatch dark chrome.
  pack <- .glass_tokens("light", blur, saturation, radius)

  defaults <- list(
    version = 5,
    preset = "bootstrap",
    primary = primary,
    "body-bg" = pack$body_bg,
    "body-color" = pack$body_color,
    "font-family-sans-serif" = .glass_font_stack(),
    "border-radius" = "1.1rem",
    "border-radius-lg" = radius,
    "border-radius-sm" = "0.85rem",
    "card-border-width" = "1px",
    "card-border-color" = pack$glass_border,
    "input-border-color" = pack$glass_border,
    "navbar-padding-y" = "0.75rem",
    "btn-font-weight" = 600,
    "btn-font-size" = "0.9375rem",
    "btn-line-height" = 1.2,
    "btn-padding-y" = ".55rem",
    "btn-padding-x" = "1.2rem",
    "btn-border-width" = "1px",
    # Bootstrap color-contrast() defaults to WCAG AA 4.5:1. White on system
    # blue #007AFF is ~4.02:1, so the gate picks black for buttons, text-bg-*,
    # active states, etc. 3:1 is WCAG UI-component minimum and lets white win
    # on brand blues/purples while pastels (info cyan, warning yellow) still
    # get dark ink. glass.scss glass-on() + solid .bg-* rules are the CSS
    # safety net for value boxes (which use .bg-primary without text color).
    "min-contrast-ratio" = 3,
    # Explicit active-on-accent ink (SVG checks/switches/pagination).
    "component-active-color" = "#ffffff",
    "form-check-input-checked-color" = "#ffffff",
    "form-check-input-indeterminate-color" = "#ffffff",
    "form-switch-checked-color" = "#ffffff",
    "pagination-active-color" = "#ffffff"
  )
  if (design != "classic") {
    # Use the upstream color-contrast() calculation for text. Keep the
    # white glyph on checked boxes as a non-text indicator.
    defaults[["min-contrast-ratio"]] <- 4.5
    defaults[["card-spacer-y"]] <- "1rem"
    defaults[["card-spacer-x"]] <- "1rem"
    defaults[["card-cap-padding-y"]] <- ".75rem"
    defaults[["nav-link-font-weight"]] <- 500
    defaults[["nav-pills-border-radius"]] <- "1.5rem"
  }
  # Respect bslib's own bg/fg and font arguments when provided. Bootstrap
  # variable names passed through ... override shinyglass defaults once.
  if (!is.null(overrides$bg)) defaults[["body-bg"]] <- NULL
  if (!is.null(overrides$fg)) defaults[["body-color"]] <- NULL
  if (!is.null(overrides$base_font)) defaults[["font-family-sans-serif"]] <- NULL
  theme <- if (!is.null(.base)) {
    do.call(bslib::bs_theme_update, c(list(theme = .base, primary = primary), overrides))
  } else {
    do.call(bslib::bs_theme, .glass_merge(defaults, overrides))
  }
  # These values need upstream variables to exist. Use the declarations
  # layer after Bootstrap defaults and before it emits any component rules.
  if (design != "classic" && is.null(.base)) {
    derived <- list(
      "component-active-color" = "color-contrast($primary)",
      "pagination-active-color" = "color-contrast($primary)",
      "card-cap-padding-x" = "$card-spacer-x",
      "accordion-button-active-bg" = "rgba($primary, .08)",
      "accordion-button-active-color" = "$body-color",
      "input-focus-border-color" = "$primary"
    )
    derived <- derived[setdiff(names(derived), names(overrides))]
    if (length(derived)) {
      theme <- do.call(bslib::bs_add_variables, c(list(theme = theme, .where = "declarations"), derived))
    }
  }
  theme <- bslib::bs_add_variables(
    theme,
    # Shared knobs still used by Sass ($glass-blur, etc.)
    "glass-bg" = pack$glass_bg,
    "glass-bg-hover" = pack$glass_bg_hover,
    "glass-border" = pack$glass_border,
    "glass-shadow" = pack$glass_shadow,
    "glass-elevated-shadow" = pack$glass_elevated_shadow,
    "glass-blur" = paste0(blur, "px"),
    "glass-saturate" = paste0(saturation, "%"),
    "glass-radius" = radius,
    "glass-highlight" = pack$glass_highlight,
    "glass-specular" = pack$glass_specular,
    "glass-menu-bg" = pack$glass_menu_bg,
    "glass-menu-color" = pack$glass_menu_color,
    "glass-page-bg" = pack$page_bg,
    "glass-orb-1" = pack$orb_1,
    "glass-orb-2" = pack$orb_2,
    "glass-orb-3" = pack$orb_3
  )

  glass_scss <- system.file("scss", "glass.scss", package = "shinyglass")
  theme <- bslib::bs_add_rules(theme, sass::sass_file(glass_scss))
  # Independent tokens follow a later bs_theme_update(), including a theme
  # replaced via session$setCurrentTheme(). Client overrides never write them.
  bridge <- paste0(
    ":root { --sg-bslib-primary: #{$primary};",
    " --sg-bslib-button-weight: #{$btn-font-weight};",
    " --sg-bslib-button-size: #{$btn-font-size};",
    " --sg-bslib-button-line: #{$btn-line-height}; }"
  )
  if (!is.null(.base) || any(c("bg", "fg", "body-bg", "body-color", "brand") %in% names(overrides))) {
    # Apply the original color pair in its matching mode only.
    bridge <- paste0(bridge,
      "@if type-of($body-bg) == color and type-of($body-color) == color {",
      "$mode: if(lightness($body-bg) < 50%, dark, light);",
      ":root[data-glass-design]:not([data-glass-design='classic'])[data-glass-preset='#{$mode}'] {",
      "--sg-paper: #{$body-bg}; --sg-ink: #{$body-color};",
      "--sg-muted: #{mix($body-color, $body-bg, 75%)};",
      "--sg-canvas: #{mix($body-color, $body-bg, 4%)};",
      "--glass-body-color: #{$body-color}; --glass-body-bg: #{$body-bg}; }}")
  }
  theme <- bslib::bs_add_rules(theme, bridge)

  pkg_version <- as.character(utils::packageVersion("shinyglass"))
  js_src <- system.file("js", "min", package = "shinyglass")

  # Early head script: set data-glass-preset before first paint.
  # "auto" resolves prefers-color-scheme on the client.
  head_script <- .glass_preset_head_script(
    preset = preset,
    tint = tint,
    specular = specular,
    nav_morph = nav_morph,
    ambient_motion = ambient_motion,
    primary = primary,
    material = material,
    plot_surface = plot_surface,
    intensity = intensity,
    persist = persist,
    scene = scene,
    wallpaper = wallpaper,
    flatten = flatten,
    refraction = refraction,
    morph = morph,
    press = press,
    scroll_edge = scroll_edge,
    minimize_tabs = minimize_tabs,
    icon_style = icon_style,
    floating_sidebar = floating_sidebar,
    pointer_specular = pointer_specular,
    nav_pill = nav_pill,
    style = style,
    motion = motion,
    font = font
  )

  config <- sprintf(
    paste0("root.dataset.glassDesign='%s';root.dataset.glassControls='%s';",
           "root.dataset.glassDensity='%s';root.dataset.glassPerformance='%s';"),
    design, tolower(as.character(controls)), density, performance
  )
  head_script <- sub("root.dataset.glassFont=", paste0(config, "root.dataset.glassFont="),
                     head_script, fixed = TRUE)

  # htmlDependency (not tagFunction-returned tags) so htmltools does not
  # warn when dependencies are resolved via bs_theme_dependencies().
  preset_dep <- htmltools::htmlDependency(
    name = "shinyglass-preset",
    version = pkg_version,
    src = js_src,
    head = head_script,
    all_files = FALSE
  )

  glass_js <- htmltools::htmlDependency(
    name = "shinyglass",
    version = pkg_version,
    src = js_src,
    script = c("shiny-glass.js", "glass-ios27.js"),
    all_files = FALSE
  )
  layers <- list(
    sass::sass_layer(html = preset_dep),
    sass::sass_layer(html = glass_js)
  )
  if (mobile) {
    layers <- c(layers, list(sass::sass_layer(html = .glass_mobile_dependency())))
  }
  if (identical(font, "matched")) {
    layers <- c(layers, list(sass::sass_layer(html = .glass_font_dependency())))
  }
  theme <- do.call(bslib::bs_bundle, c(list(theme), layers))
  if (length(user_tokens)) {
    theme <- glass_add_tokens(theme, user_tokens)
  }
  attr(theme, "shinyglass") <- TRUE
  theme
}

#' Update glass theme options in a running app
#'
#' Send a message to the browser to change the Liquid Glass preset, accent
#' color, intensity, or content-tint behavior without reloading the page.
#' Requires a page that used [glass_theme()] (so `shiny-glass.js` is loaded).
#'
#' `primary` updates CSS variables (`--bs-primary`, `--bs-primary-rgb`,
#' `--glass-primary`) so buttons, checks, and other accent surfaces follow the
#' new color. Sass-baked one-off colors may not all switch until a full reload.
#' `intensity` updates fill/blur along the Ultra Clear to Tinted spectrum
#' (see [glass_intensity_slider()]).
#'
#' @param session A Shiny session object (usually the `session` argument of
#'   the server function).
#' @param preset Optional. `"light"`, `"dark"`, or `"auto"`.
#' @param tint Optional logical. Enable or disable content-aware ambient tint.
#' @param primary Optional accent color (hex like `"#AF52DE"` or `rgb()`).
#' @param intensity Optional numeric in \eqn{[0, 1]}: Ultra Clear (`0`) to
#'   Tinted (`1`).
#' @param material Optional `"regular"` or `"clear"`. `"clear"` is deprecated;
#'   when `intensity` is omitted it is sent as intensity `0.12`.
#' @param plot_surface Optional `"clear"` or `"opaque"`.
#' @param ambient_motion Optional logical.
#' @param scene Optional scene id from [glass_scenes()].
#' @param flatten Optional logical. See [glass_flatten()].
#' @param tokens Optional named list of CSS token overrides (see
#'   [glass_add_tokens()]). Applied live via CSS variables.
#' @param refraction,morph,press,scroll_edge,minimize_tabs,floating_sidebar
#'   Optional logicals. See [glass_theme()].
#' @param icon_style Optional `"clear"`, `"color"`, or `"all"`.
#' @param pointer_specular,nav_pill,motion Optional logicals. See
#'   [glass_theme()].
#' @param design,density,performance Optional display settings as in [glass_theme()].
#' @param specular,nav_morph Optional logicals for highlights and compact
#'   navigation. See [glass_theme()].
#' @param contrast Increase contrast with `"more"` or follow `"system"`.
#' @param transparency Choose `"reduce"` or `"system"`. System accessibility
#'   settings still take priority.
#' @param text_size Reading size, one of `"system"`, `"large"`, or `"larger"`.
#' @param style Optional `"default"`, `"clear"`, or `"tinted"`. Also sets
#'   intensity when `intensity` is not given.
#'
#' @return `session`, invisibly.
#'
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   library(shinyglass)
#'
#'   ui <- fluidPage(
#'     theme = glass_theme(),
#'     glass_theme_toggle(),
#'     selectInput("accent", "Accent", c("#007AFF", "#AF52DE", "#FF9500"))
#'   )
#'
#'   server <- function(input, output, session) {
#'     observe_glass_theme_toggle(input, session)
#'     observeEvent(input$accent, {
#'       update_glass_theme(session, primary = input$accent)
#'     }, ignoreInit = TRUE)
#'   }
#'
#'   shinyApp(ui, server)
#' }
#'
#' @seealso [glass_theme()], [glass_flatten()], [observe_glass()]
#' @family glass themes
#' @export
update_glass_theme <- function(
    session,
    preset = NULL,
    tint = NULL,
    primary = NULL,
    intensity = NULL,
    material = NULL,
    plot_surface = NULL,
    ambient_motion = NULL,
    scene = NULL,
    flatten = NULL,
    tokens = NULL,
    refraction = NULL,
    morph = NULL,
    press = NULL,
    scroll_edge = NULL,
    minimize_tabs = NULL,
    icon_style = NULL,
    floating_sidebar = NULL,
    pointer_specular = NULL,
    nav_pill = NULL,
    style = NULL,
    motion = NULL, design = NULL, density = NULL, performance = NULL,
    specular = NULL, nav_morph = NULL, contrast = NULL,
    transparency = NULL, text_size = NULL) {
  if (missing(session) || is.null(session)) {
    .glass_need_session("update_glass_theme")
  }
  if (!is.null(preset)) {
    preset <- match.arg(preset, c("light", "dark", "auto"))
  }
  if (!is.null(tint)) {
    .glass_assert_flag(tint, "tint")
  }
  if (!is.null(primary)) {
    primary <- .glass_normalize_color(primary)
  }
  if (!is.null(intensity)) {
    intensity <- .glass_normalize_intensity(intensity)
  }
  if (!is.null(material)) {
    material <- match.arg(material, c("regular", "clear"))
    if (identical(material, "clear")) {
      .glass_deprecate_material_clear()
      if (is.null(intensity)) {
        intensity <- .glass_clear_material_intensity()
      }
    }
  }
  if (!is.null(plot_surface)) {
    plot_surface <- match.arg(plot_surface, c("clear", "opaque"))
  }
  if (!is.null(ambient_motion)) {
    .glass_assert_flag(ambient_motion, "ambient_motion")
  }
  if (!is.null(scene)) {
    scene <- .glass_normalize_scene(scene)
  }
  if (!is.null(flatten)) {
    .glass_assert_flag(flatten, "flatten")
  }
  if (!is.null(tokens)) {
    tokens <- .glass_normalize_token_list(tokens)
  }
  if (!is.null(refraction)) {
    .glass_assert_flag(refraction, "refraction")
  }
  if (!is.null(morph)) {
    .glass_assert_flag(morph, "morph")
  }
  if (!is.null(press)) {
    .glass_assert_flag(press, "press")
  }
  if (!is.null(scroll_edge)) {
    .glass_assert_flag(scroll_edge, "scroll_edge")
  }
  if (!is.null(minimize_tabs)) {
    .glass_assert_flag(minimize_tabs, "minimize_tabs")
  }
  if (!is.null(floating_sidebar)) {
    .glass_assert_flag(floating_sidebar, "floating_sidebar")
  }
  if (!is.null(icon_style)) {
    icon_style <- match.arg(icon_style, c("clear", "color", "all"))
  }
  if (!is.null(pointer_specular)) .glass_assert_flag(pointer_specular, "pointer_specular")
  if (!is.null(nav_pill)) .glass_assert_flag(nav_pill, "nav_pill")
  if (!is.null(motion)) .glass_assert_flag(motion, "motion")
  if (!is.null(style)) {
    style <- match.arg(style, c("default", "clear", "tinted"))
    if (is.null(intensity)) intensity <- .glass_style_intensity(style, NULL)
  }
  payload <- list()
  if (!is.null(preset)) payload$preset <- preset
  if (!is.null(tint)) payload$tint <- tint
  if (!is.null(primary)) payload$primary <- primary
  if (!is.null(intensity)) payload$intensity <- intensity
  if (!is.null(material)) payload$material <- material
  if (!is.null(plot_surface)) payload$plot_surface <- plot_surface
  if (!is.null(ambient_motion)) payload$ambient_motion <- ambient_motion
  if (!is.null(scene)) payload$scene <- scene
  if (!is.null(flatten)) payload$flatten <- flatten
  if (length(tokens)) payload$tokens <- tokens
  if (!is.null(refraction)) payload$refraction <- refraction
  if (!is.null(morph)) payload$morph <- morph
  if (!is.null(press)) payload$press <- press
  if (!is.null(scroll_edge)) payload$scroll_edge <- scroll_edge
  if (!is.null(minimize_tabs)) payload$minimize_tabs <- minimize_tabs
  if (!is.null(icon_style)) payload$icon_style <- icon_style
  if (!is.null(floating_sidebar)) payload$floating_sidebar <- floating_sidebar
  if (!is.null(pointer_specular)) payload$pointer_specular <- pointer_specular
  if (!is.null(nav_pill)) payload$nav_pill <- nav_pill
  if (!is.null(style)) payload$style <- style
  if (!is.null(motion)) payload$motion <- motion

  if (!is.null(design)) payload$design <- match.arg(design, c("classic", "adaptive", "minimal"))
  if (!is.null(density)) payload$density <- match.arg(density, c("auto", "compact", "comfortable"))
  if (!is.null(performance)) payload$performance <- match.arg(performance, c("auto", "full", "light"))
  if (!is.null(specular)) {
    .glass_assert_flag(specular, "specular")
    payload$specular <- specular
  }
  if (!is.null(nav_morph)) {
    .glass_assert_flag(nav_morph, "nav_morph")
    payload$nav_morph <- nav_morph
  }
  if (!is.null(contrast)) payload$contrast <- match.arg(contrast, c("system", "more"))
  if (!is.null(transparency)) {
    payload$transparency <- match.arg(transparency, c("system", "reduce"))
  }
  if (!is.null(text_size)) payload$text_size <- match.arg(text_size, c("system", "large", "larger"))
  if (!length(payload)) return(invisible(session))

  # Dual-channel delivery: structured shinyglass payload + legacy glassPreset
  # string. Some hosts rewrite or drop one channel but not both; the client
  # also applies user-driven preset/intensity changes immediately (see JS).
  session$sendCustomMessage("shinyglass", payload)
  if (!is.null(preset)) {
    session$sendCustomMessage("glassPreset", preset)
  }
  invisible(session)
}

#' Light / dark / auto theme toggle buttons
#'
#' Drop-in button group for switching the glass preset. Each button sets the
#' preset on the client immediately (`window.shinyglass.setPreset`) and also
#' has a 'shiny' input id so [observe_glass_theme_toggle()] can keep the server
#' in sync (important on hosts that rewrite custom messages).
#'
#' @param inputId Base id. Buttons are `{inputId}_light`, `{inputId}_dark`,
#'   and `{inputId}_auto`.
#' @param selected Initially highlighted mode (`"light"`, `"dark"`, or
#'   `"auto"`). Cosmetic only; the page theme still comes from [glass_theme()].
#' @param labels Named character vector for button labels. Names must be
#'   `light`, `dark`, and/or `auto`.
#' @param class Extra CSS classes for the wrapper.
#'
#' @return An [htmltools::tag()] button group.
#'
#' @seealso [observe_glass_theme_toggle()], [update_glass_theme()],
#'   [glass_preset_input()]
#' @family glass controls
#' @examples
#' glass_theme_toggle(selected = "dark")
#' @export
glass_theme_toggle <- function(
    inputId = "glass_toggle",
    selected = c("auto", "light", "dark"),
    labels = c(light = "Light", dark = "Dark", auto = "Auto (OS)"),
    class = "glass-theme-toggle") {
  selected <- match.arg(selected)
  .glass_assert_input_id(inputId)
  modes <- c("light", "dark", "auto")
  if (is.null(names(labels)) || !all(modes %in% names(labels))) {
    stop(
      "`labels` must be a named vector with names \"light\", \"dark\", and \"auto\". ",
      "Example: c(light = \"Light\", dark = \"Dark\", auto = \"Auto\").",
      call. = FALSE
    )
  }

  btns <- lapply(modes, function(mode) {
    id <- paste0(inputId, "_", mode)
    active <- identical(mode, selected)
    btn_class <- if (active) "btn-sm btn-primary" else "btn-sm btn-secondary"
    shiny::actionButton(
      inputId = id,
      label = unname(labels[[mode]]),
      class = btn_class,
      `data-glass-preset-mode` = mode,
      `aria-pressed` = if (active) "true" else "false"
    )
  })

  htmltools::div(
    class = class,
    role = "group",
    `aria-label` = "Glass theme preset",
    btns
  )
}

#' Observe [glass_theme_toggle()] buttons on the server
#'
#' Wires the three toggle inputs to [update_glass_theme()] so session state
#' stays aligned with the client (needed on some hosts that rewrite 'shiny'
#' messaging).
#'
#' @param input The server `input` object.
#' @param session The server `session` object.
#' @param inputId Same base id passed to [glass_theme_toggle()].
#'
#' @return `NULL`, invisibly. Called for side effects (registers observers).
#' @seealso [glass_theme_toggle()], [update_glass_theme()], [observe_glass()]
#' @family glass controls
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   ui <- fluidPage(
#'     theme = glass_theme(),
#'     glass_theme_toggle()
#'   )
#'   server <- function(input, output, session) {
#'     observe_glass_theme_toggle(input, session)
#'   }
#'   shinyApp(ui, server)
#' }
#' @export
observe_glass_theme_toggle <- function(input, session, inputId = "glass_toggle") {
  if (missing(input) || missing(session)) {
    .glass_need_server("observe_glass_theme_toggle")
  }
  .glass_assert_input_id(inputId)

  shiny::observeEvent(
    input[[paste0(inputId, "_light")]],
    update_glass_theme(session, preset = "light"),
    ignoreInit = TRUE
  )
  shiny::observeEvent(
    input[[paste0(inputId, "_dark")]],
    update_glass_theme(session, preset = "dark"),
    ignoreInit = TRUE
  )
  shiny::observeEvent(
    input[[paste0(inputId, "_auto")]],
    update_glass_theme(session, preset = "auto"),
    ignoreInit = TRUE
  )
  invisible(NULL)
}

#' Light / dark / auto preset select input
#'
#' Drop-in [shiny::selectInput()] for the glass theme preset. The client applies
#' the change **immediately** via `window.shinyglass.setPreset()` (marked with
#' `data-glass-preset-input`), so Light/Dark/Auto works even when custom
#' messages are delayed or rewritten (e.g. on some shinyapps.io hosts). Pair
#' with [observe_glass_preset_input()] so the server stays in sync.
#'
#' @param inputId The `input` slot that will be used to access the value.
#' @param label Display label for the control (or `NULL` for none).
#' @param selected Initially selected mode (`"light"`, `"dark"`, or `"auto"`).
#' @param choices Named character vector of choices. Defaults to Light / Dark /
#'   Auto (OS). Names are labels; values must be `light`, `dark`, and/or `auto`.
#' @param width The width of the input (e.g. `"100%"`).
#'
#' @return A [shiny::selectInput()] tag (with glass client bindings).
#'
#' @seealso [observe_glass_preset_input()], [glass_theme_toggle()],
#'   [update_glass_theme()]
#' @family glass controls
#' @examples
#' glass_preset_input(selected = "light")
#' @export
glass_preset_input <- function(
    inputId = "glass_preset",
    label = "Theme preset",
    selected = c("auto", "light", "dark"),
    choices = c("Light" = "light", "Dark" = "dark", "Auto (OS)" = "auto"),
    width = NULL) {
  selected <- match.arg(selected)
  .glass_assert_input_id(inputId)
  vals <- unname(choices)
  if (!all(vals %in% c("light", "dark", "auto"))) {
    stop(
      "`choices` values must be \"light\", \"dark\", and/or \"auto\". ",
      "Example: c(Light = \"light\", Dark = \"dark\", Auto = \"auto\").",
      call. = FALSE
    )
  }
  if (!selected %in% vals) {
    stop(
      "`selected` must be one of the values in `choices` (the right-hand side), such as \"auto\".",
      call. = FALSE
    )
  }

  sel <- shiny::selectInput(
    inputId = inputId,
    label = label,
    choices = choices,
    selected = selected,
    width = width
  )

  # Mark the widget so shiny-glass.js applies setPreset on change (client-first).
  # Prefer tagging the <select>; fall back to the outer container.
  if (requireNamespace("htmltools", quietly = TRUE) &&
      exists("tagQuery", where = asNamespace("htmltools"), inherits = FALSE)) {
    sel <- htmltools::tagQuery(sel)$
      find("select")$
      addClass("glass-preset-input")$
      addAttrs(`data-glass-preset-input` = inputId)$
      allTags()
  } else if (is.list(sel) && !is.null(sel$attribs)) {
    sel$attribs$`data-glass-preset-input` <- inputId
    sel$attribs$class <- paste(sel$attribs$class %||% "", "glass-preset-input-wrap")
  }

  sel
}

`%||%` <- function(x, y) {
  if (is.null(x) || length(x) == 0L || (is.character(x) && !nzchar(x[[1]]))) y else x
}

#' Observe [glass_preset_input()] on the server
#'
#' Wires a preset select to [update_glass_theme()] so session state stays
#' aligned with the client (the client already applied the preset live).
#'
#' @param input The server `input` object.
#' @param session The server `session` object.
#' @param inputId Same id passed to [glass_preset_input()].
#'
#' @return An [shiny::observeEvent()] observer (invisibly).
#' @seealso [glass_preset_input()], [update_glass_theme()]
#' @family glass controls
#' @examples
#' if (interactive()) {
#'   library(shiny)
#'   ui <- fluidPage(
#'     theme = glass_theme(),
#'     glass_preset_input()
#'   )
#'   server <- function(input, output, session) {
#'     observe_glass_preset_input(input, session)
#'   }
#'   shinyApp(ui, server)
#' }
#' @export
observe_glass_preset_input <- function(input, session, inputId = "glass_preset") {
  if (missing(input) || missing(session)) {
    .glass_need_server("observe_glass_preset_input")
  }
  .glass_assert_input_id(inputId)
  shiny::observeEvent(
    input[[inputId]],
    {
      val <- input[[inputId]]
      if (is.null(val) || !nzchar(val) || !val %in% c("light", "dark", "auto")) {
        return()
      }
      update_glass_theme(session, preset = val)
    },
    ignoreInit = TRUE,
    ignoreNULL = TRUE
  )
}

#' Resolved light or dark appearance
#'
#' When the user picks **Auto**, `input$preset` stays `"auto"` so checks like
#' `identical(input$preset, "dark")` stay FALSE and plots keep light ink on a
#' dark page. The client publishes the *resolved* appearance as
#' `input$glass_resolved_preset` (`"light"` or `"dark"`).
#'
#' @param input The server `input` object.
#' @param default Fallback if the client has not reported yet (`"light"` or
#'   `"dark"`).
#'
#' @return `"light"` or `"dark"`.
#' @seealso [glass_plot_colors()], [glass_theme()]
#' @family glass controls
#' @examples
#' glass_resolved_preset(default = "dark")
#' @export
glass_resolved_preset <- function(input, default = c("light", "dark")) {
  default <- match.arg(default)
  if (missing(input) || is.null(input)) {
    return(default)
  }
  v <- input[["glass_resolved_preset"]]
  if (length(v) == 1L && !is.na(v) && v %in% c("light", "dark")) {
    return(as.character(v))
  }
  for (key in c("preset", "glass_preset")) {
    p <- input[[key]]
    if (length(p) == 1L && !is.na(p) && p %in% c("light", "dark")) {
      return(as.character(p))
    }
  }
  default
}

.glass_font_stack <- function() {
  paste(
    "-apple-system",
    "BlinkMacSystemFont",
    '"SF Pro Display"',
    '"SF Pro Text"',
    '"Segoe UI"',
    "Roboto",
    "Helvetica",
    "Arial",
    "sans-serif",
    sep = ", "
  )
}

.glass_assert_flag <- function(value, name) {
  if (is.logical(value) && length(value) == 1L && !is.na(value)) {
    return(invisible(value))
  }
  stop(
    "`", name, "` must be a single TRUE or FALSE.",
    call. = FALSE
  )
}

.glass_assert_flags <- function(...) {
  flags <- list(...)
  for (name in names(flags)) {
    .glass_assert_flag(flags[[name]], name)
  }
  invisible(NULL)
}

.glass_assert_input_id <- function(inputId) {
  ok <- is.character(inputId) && length(inputId) == 1L &&
    !is.na(inputId) && nzchar(inputId)
  if (!ok) {
    stop(
      "`inputId` must be one non-empty string, such as \"glass_toggle\".",
      call. = FALSE
    )
  }
  invisible(inputId)
}

.glass_need_session <- function(fun) {
  stop(
    "Pass the Shiny `session` into ", fun, "(). ",
    "Call it from server = function(input, output, session), not while building the UI.",
    call. = FALSE
  )
}

.glass_need_server <- function(fun) {
  stop(
    "Call ", fun, "(input, session) inside the server function. ",
    "`input` and `session` are the arguments in server = function(input, output, session). ",
    "Do not call it while building the UI.",
    call. = FALSE
  )
}

.glass_default_intensity <- function() {
  0.5
}

.glass_clear_material_intensity <- function() {
  0.12
}

.glass_deprecate_material_clear <- function() {
  .Deprecated(
    new = "intensity",
    msg = paste(
      "`material = \"clear\"` is deprecated in shinyglass 0.5.0 and will be removed in a future release.",
      "Delete the `material` argument and pass `intensity` instead.",
      "0 is Ultra Clear, 1 is Tinted, and the default is 0.5.",
      "When `intensity` is omitted, clear glass maps to intensity 0.12 so existing apps stay clearer than the midpoint.",
      "To keep that look, write intensity = 0.12."
    )
  )
}

.glass_intensity_head_js <- function() {
  path <- system.file("js", "glass-intensity-head.js", package = "shinyglass")
  if (!nzchar(path) || !file.exists(path)) {
    return("")
  }
  paste(readLines(path, warn = FALSE), collapse = "\n")
}

.glass_normalize_intensity <- function(intensity) {
  if (!(is.numeric(intensity) && length(intensity) == 1L && !is.na(intensity))) {
    stop(
      "`intensity` must be one number from 0 (Ultra Clear) to 1 (Tinted). The default is 0.5.",
      call. = FALSE
    )
  }
  if (intensity < 0 || intensity > 1) {
    stop(
      "`intensity` must be between 0 (Ultra Clear) and 1 (Tinted). The default is 0.5. ",
      "For the old clear look, pass intensity = 0.12 instead of material = \"clear\".",
      call. = FALSE
    )
  }
  as.numeric(intensity)
}

.glass_normalize_color <- function(primary) {
  if (!(is.character(primary) && length(primary) == 1L && !is.na(primary))) {
    stop(
      "`primary` must be one color string: a hex such as \"#007AFF\", rgb() or rgba(), or a name from names(glass_system_colors()) such as \"blue\".",
      call. = FALSE
    )
  }
  primary <- trimws(primary)
  if (!nzchar(primary)) {
    stop(
      "`primary` is empty. Pass a hex color such as \"#007AFF\" or a name from glass_system_colors().",
      call. = FALSE
    )
  }
  pal <- glass_system_colors()
  hit <- pal[tolower(names(pal)) == tolower(primary)]
  if (length(hit) == 1L) {
    return(unname(hit))
  }
  # Accept #RGB, #RRGGBB, or rgb()/rgba() - leave other CSS colors to the browser.
  if (grepl("^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$", primary) ||
    grepl("^rgba?\\(", primary, ignore.case = TRUE)) {
    return(primary)
  }
  # Named colors / other CSS - still pass through for flexibility
  primary
}

.glass_normalize_wallpaper <- function(wallpaper) {
  if (is.null(wallpaper) || (is.character(wallpaper) && !nzchar(wallpaper))) {
    return(NULL)
  }
  if (!(is.character(wallpaper) && length(wallpaper) == 1L && !is.na(wallpaper))) {
    stop(
      "`wallpaper` must be one string: an https URL, a data:image/... URI, or a path starting with \"/\" or \"./\". Pass NULL to use the scene wallpaper.",
      call. = FALSE
    )
  }
  wallpaper <- trimws(wallpaper)
  wallpaper <- sub("^url\\((['\"]?)(.*)\\1\\)$", "\\2", wallpaper)
  if (grepl("[\"'<>\\\\]", wallpaper)) {
    stop(
      "`wallpaper` must not contain quotes, backslashes, or HTML. Pass the bare URL, for example \"https://example.com/photo.jpg\".",
      call. = FALSE
    )
  }
  if (!grepl("^(https?:|data:image/|/|\\./)", wallpaper, ignore.case = TRUE)) {
    stop(
      "`wallpaper` must be an https URL, a data:image/... URI, or a path starting with \"/\" or \"./\". ",
      "Do not pass a javascript: URL or a bare filename. Pass NULL to use the scene wallpaper.",
      call. = FALSE
    )
  }
  wallpaper
}

# For a solid accent, use the higher of the two black/white contrast
# ratios. The same decision is made in Sass and after live changes.
.glass_on_color <- function(color, light = "#ffffff", dark = "#000000") {
  rgb <- .glass_hex_to_rgb(color)
  if (is.null(rgb)) return(light)
  x <- c(rgb$r, rgb$g, rgb$b) / 255
  linear <- ifelse(x <= .04045, x / 12.92, ((x + .055) / 1.055)^2.4)
  y <- sum(c(.2126, .7152, .0722) * linear)
  if ((y + .05) / .05 > 1.05 / (y + .05)) dark else light
}

.glass_tokens <- function(preset, blur, saturation, radius) {
  if (preset == "light") {
    list(
      body_bg = "#f2f2f7",
      body_color = "#1d1d1f",
      glass_bg = "rgba(255, 255, 255, 0.30)",
      glass_bg_hover = "rgba(255, 255, 255, 0.41)",
      glass_border = "rgba(255, 255, 255, 0.85)",
      glass_shadow = "rgba(0, 0, 0, 0.10)",
      glass_elevated_shadow = "rgba(0, 0, 0, 0.16)",
      glass_highlight = "rgba(255, 255, 255, 1)",
      glass_specular = "rgba(255, 255, 255, 0.95)",
      glass_menu_bg = "rgba(255, 255, 255, 0.84)",
      glass_menu_color = "#1d1d1f",
      page_bg = "linear-gradient(160deg, #eef1f8 0%, #f5f5f7 42%, #ebe8f4 78%, #e6eef8 100%)",
      orb_1 = "rgba(0, 122, 255, 0.18)",
      orb_2 = "rgba(175, 82, 222, 0.12)",
      orb_3 = "rgba(90, 200, 250, 0.14)"
    )
  } else {
    list(
      body_bg = "#000000",
      body_color = "#f5f5f7",
      glass_bg = "rgba(255, 255, 255, 0.16)",
      glass_bg_hover = "rgba(255, 255, 255, 0.23)",
      glass_border = "rgba(255, 255, 255, 0.55)",
      glass_shadow = "rgba(0, 0, 0, 0.48)",
      glass_elevated_shadow = "rgba(0, 0, 0, 0.62)",
      glass_highlight = "rgba(255, 255, 255, 0.22)",
      glass_specular = "rgba(255, 255, 255, 0.69)",
      glass_menu_bg = "rgba(58, 58, 60, 0.79)",
      glass_menu_color = "#f5f5f7",
      page_bg = "linear-gradient(160deg, #0a0a12 0%, #000000 45%, #100a16 80%, #060a14 100%)",
      orb_1 = "rgba(10, 132, 255, 0.28)",
      orb_2 = "rgba(191, 90, 242, 0.20)",
      orb_3 = "rgba(100, 210, 255, 0.16)"
    )
  }
}

.glass_preset_head_script <- function(
    preset,
    tint,
    specular,
    nav_morph,
    primary = "#007AFF",
    material = "regular",
    plot_surface = "clear",
    intensity = 0.5,
    ambient_motion = TRUE,
    persist = FALSE,
    scene = "default",
    wallpaper = NULL,
    flatten = FALSE,
    refraction = TRUE,
    morph = TRUE,
    press = TRUE,
    scroll_edge = TRUE,
    minimize_tabs = TRUE,
    icon_style = "clear",
    floating_sidebar = FALSE,
    pointer_specular = TRUE,
    nav_pill = TRUE,
    style = "default",
    motion = TRUE,
    font = "matched") {
  # Inline early so first paint uses the right pack. Keep this free of
  # external deps (runs before shiny-glass.js).
  rgb <- .glass_hex_to_rgb(primary)
  on_primary <- .glass_on_color(primary)
  rgb_css <- if (is.null(rgb)) {
    "null"
  } else {
    sprintf("{r:%d,g:%d,b:%d}", rgb$r, rgb$g, rgb$b)
  }
  material <- if (identical(material, "clear")) "clear" else "regular"
  plot_surface <- if (identical(plot_surface, "opaque")) "opaque" else "clear"
  intensity <- .glass_normalize_intensity(intensity)
  wall_js <- if (is.null(wallpaper)) "null" else jsonlite_quote(wallpaper)
  scene_map <- paste(
    vapply(.glass_scene_names(), function(s) sprintf("%s:1", s), character(1)),
    collapse = ","
  )
  sprintf(
    paste0(
      "<script>(function(){",
      "var p=%s;",
      "var intensity=%s;",
      "var prim=%s;",
      "var material=%s;",
      "var plotSurface=%s;",
      "var scene=%s;",
      "var persist=%s;",
      "var wallpaper=%s;",
      "var flatten=%s;",
      "var scenes={%s};",
      "var root=document.documentElement;",
      "if(persist){",
      "try{",
      "var key='shinyglass:'+((location.pathname||'/').replace(/\\/$/, '')||'/');",
      "var raw=localStorage.getItem(key);",
      "if(raw){var st=JSON.parse(raw);",
      "if(st.preset==='light'||st.preset==='dark'||st.preset==='auto')p=st.preset;",
      "if(typeof st.intensity==='number')intensity=st.intensity;",
      "if(typeof st.primary==='string'&&st.primary)prim=st.primary;",
      "if(st.material==='clear'||st.material==='regular')material=st.material;",
      "if(st.plotSurface==='clear'||st.plotSurface==='opaque')plotSurface=st.plotSurface;",
      "if(st.scene&&scenes[st.scene])scene=st.scene;",
      "root.dataset.glassPersistRestored='true';}",
      "}catch(e){}",
      "}",
      "try{",
      "var q=new URLSearchParams(location.search||'');",
      "var qf=q.get('glass_flatten');",
      "if(qf==='1'||qf==='true'||qf==='on')flatten=true;",
      "}catch(e){}",
      "root.dataset.glassPersist=persist?'true':'false';",
      "root.dataset.glassMode=p;",
      "function resolve(mode){",
      "if(mode==='auto'){",
      "try{",
      "return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';",
      "}catch(e){return 'light';}",
      "}",
      "return mode==='dark'?'dark':'light';",
      "}",
      "root.dataset.glassPreset=resolve(p);",
      "root.dataset.glassMaterial=material;",
      "root.dataset.glassPlotSurface=plotSurface;",
      "root.dataset.glassScene=scene;",
      "root.dataset.glassFlatten=flatten?'true':'false';",
      "root.dataset.glassIntensity=String(intensity);",
      "root.style.setProperty('--glass-intensity',String(intensity));",
      "root.dataset.glassTint=%s;",
      "root.dataset.glassSpecular=%s;",
      "root.dataset.glassNavMorph=%s;",
      "root.dataset.glassAmbientMotion=%s;",
      "root.dataset.glassRefraction=%s;",
      "root.dataset.glassMorph=%s;",
      "root.dataset.glassPress=%s;",
      "root.dataset.glassScrollEdge=%s;",
      "root.dataset.glassMinimizeTabs=%s;",
      "root.dataset.glassIconStyle=%s;",
      "root.dataset.glassFloatingSidebar=%s;",
      "root.dataset.glassPointerSpecular=%s;",
      "root.dataset.glassNavPill=%s;",
      "root.dataset.glassStyle=%s;",
      "root.dataset.glassMotion=%s;",
      "root.dataset.glassFont=%s;",
      "try{var ua=navigator.userAgentData&&navigator.userAgentData.platform||navigator.platform||'';",
      "if(/Mac|iPhone|iPad|iPod/i.test(ua))root.dataset.glassApple='true';}catch(e){}",
      "root.style.setProperty('--glass-ior','1.5');",
      "var rgb=%s;",
      "var onPrim=%s;",
      "if(prim){root.dataset.glassPrimary=prim;",
      "root.style.setProperty('--bs-primary',prim);",
      "root.style.setProperty('--glass-primary',prim);",
      "root.style.setProperty('--glass-accent',prim);",
      "root.style.setProperty('--glass-on-primary',onPrim);",
      "if(rgb){root.style.setProperty('--bs-primary-rgb',rgb.r+', '+rgb.g+', '+rgb.b);}",
      "}",
      "if(wallpaper){root.dataset.glassWallpaper='true';",
      "root.style.setProperty('--glass-wallpaper','url(\"'+wallpaper+'\")');}",
      "%s",
      "})();</script>"
    ),
    jsonlite_quote(preset),
    sprintf("%.4f", intensity),
    jsonlite_quote(primary),
    jsonlite_quote(material),
    jsonlite_quote(plot_surface),
    jsonlite_quote(scene),
    if (isTRUE(persist)) "true" else "false",
    wall_js,
    if (isTRUE(flatten)) "true" else "false",
    scene_map,
    if (isTRUE(tint)) "\"true\"" else "\"false\"",
    if (isTRUE(specular)) "\"true\"" else "\"false\"",
    if (isTRUE(nav_morph)) "\"true\"" else "\"false\"",
    if (isTRUE(ambient_motion)) "\"true\"" else "\"false\"",
    if (isTRUE(refraction)) "\"true\"" else "\"false\"",
    if (isTRUE(morph)) "\"true\"" else "\"false\"",
    if (isTRUE(press)) "\"true\"" else "\"false\"",
    if (isTRUE(scroll_edge)) "\"true\"" else "\"false\"",
    if (isTRUE(minimize_tabs)) "\"true\"" else "\"false\"",
    jsonlite_quote(icon_style),
    if (isTRUE(floating_sidebar)) "\"true\"" else "\"false\"",
    if (isTRUE(pointer_specular)) "\"true\"" else "\"false\"",
    if (isTRUE(nav_pill)) "\"true\"" else "\"false\"",
    jsonlite_quote(style),
    if (isTRUE(motion)) "\"true\"" else "\"false\"",
    jsonlite_quote(font),
    rgb_css,
    jsonlite_quote(on_primary),
    .glass_intensity_head_js()
  )
}

.glass_hex_to_rgb <- function(color) {
  color <- trimws(as.character(color))
  if (grepl("^#([0-9A-Fa-f]{3})$", color)) {
    h <- substring(color, 2)
    h <- paste0(
      substr(h, 1, 1), substr(h, 1, 1),
      substr(h, 2, 2), substr(h, 2, 2),
      substr(h, 3, 3), substr(h, 3, 3)
    )
    color <- paste0("#", h)
  }
  if (!grepl("^#([0-9A-Fa-f]{6})$", color)) {
    return(NULL)
  }
  list(
    r = strtoi(substr(color, 2, 3), 16L),
    g = strtoi(substr(color, 4, 5), 16L),
    b = strtoi(substr(color, 6, 7), 16L)
  )
}

# Avoid depending on jsonlite just to quote a short string.
jsonlite_quote <- function(x) {
  paste0('"', gsub("([\\\\\"])", "\\\\\\1", as.character(x)), '"')
}

# Starting intensity for each glass_theme(style =) option. "default" keeps
# the caller's value (0.5 unless set).
.glass_style_intensity <- function(style, intensity) {
  switch(style,
    clear = 0.12,
    tinted = 1,
    if (is.null(intensity)) NULL else intensity
  )
}

.glass_font_dependency <- function() {
  htmltools::htmlDependency(
    name = "shinyglass-inter",
    version = "4.1",
    src = system.file("fonts", "inter", package = "shinyglass"),
    stylesheet = "shinyglass-inter.css",
    attachment = "InterVariable-latin.woff2",
    all_files = FALSE
  )
}
