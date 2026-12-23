#' Liquid Glass Design Themes for 'shiny' Applications
#'
#' For a single-file app, replace `shinyApp(ui, server)` with
#' `shinyglass::glass_app(ui, server)`. Keep the original UI and server. If a
#' framework launches the app, return `shinyglass::glass(ui)` from the page
#' factory. Both routes preserve Bootstrap 5 themes and use the system
#' appearance by default.
#'
#' To preview a trusted local app, run [glass_preview()] in its folder.
#' For a read-only look at the proposed edit, run [glass_migrate()].
#' Both accept a standard `app.R` or a split `ui.R` and `server.R` project.
#'
#' @section A small example:
#'
#' ```r
#' library(shiny)
#'
#' ui <- fluidPage(
#'   titlePanel("Observations"),
#'   sliderInput("n", "Rows to show", 1, 10, 5),
#'   tableOutput("rows")
#' )
#' server <- function(input, output, session) {
#'   output$rows <- renderTable(head(iris, input$n))
#' }
#' shinyglass::glass_app(ui, server)
#' ```
#'
#' No server changes are required. The adaptive design uses glass for controls
#' and navigation and keeps charts and tables on a steady background.
#' For a client-side appearance menu, add `controls = TRUE` to the launcher.
#' Use `persist = TRUE` to remember preferences for this app path.
#' Both options are off by default.
#'
#' @section Choosing an entry point:
#'
#' | Your app | Apply once |
#' | --- | --- |
#' | Ends with `shinyApp(ui, server)` | `shinyglass::glass_app(ui, server)` |
#' | Returns a UI in `ui.R` | `shinyglass::glass(ui)` |
#' | Shares a Bootstrap 5 theme | `theme <- shinyglass::glass(theme)` |
#' | Builds a new bslib page | `theme = shinyglass::glass_theme()` |
#' | Uses a new fluid page | `shinyglass::glass_page(...)` |
#'
#' For the older row of theme, intensity and accent controls, use
#' `glass_page(controls = TRUE)`. Keep `observe_glass(input, session)` if your
#' server uses these inputs. See the migration guide for older Bootstrap
#' layouts and new defaults.
#'
#' @section Mobile support:
#'
#' On phones, simple navbar tabs move into a floating bottom bar and
#' collapsible sidebars open in a sheet. Set `mobile = FALSE` to keep your
#' own navigation. The controls use the original inputs and Shiny bindings.
#'
#' @section Key options:
#' | Argument | Default | Allowed |
#' | --- | --- | --- |
#' | `preset` | `"auto"` | `"light"`, `"dark"`, `"auto"` |
#' | `design` | `"adaptive"` | `"adaptive"`, `"classic"`, `"minimal"` |
#' | `intensity` | `0.5` | From `0` (Ultra Clear) to `1` (Tinted) |
#' | `primary` | `"#007AFF"` | Hex, RGB or a system color name |
#' | `material` | `"regular"` | `"regular"` |
#' | `plot_surface` | `"opaque"` | `"clear"`, `"opaque"` |
#' | `scene` | `"default"` | `names(glass_scenes())` |
#' | `persist` | `FALSE` | `TRUE` or `FALSE` |
#' | `refraction`, `morph`, `press` | `TRUE` | `TRUE` or `FALSE` |
#' | `scroll_edge`, `minimize_tabs` | `TRUE` | `TRUE` or `FALSE` |
#' | `icon_style` | `"clear"` | `"clear"`, `"color"`, `"all"` |
#' | `floating_sidebar` | `FALSE` | `TRUE` or `FALSE` |
#' | `specular` | `TRUE` | `TRUE` or `FALSE` |
#' | `pointer_specular`, `nav_pill` | `TRUE` | `TRUE` or `FALSE` |
#' | `motion` | `TRUE` | `TRUE` or `FALSE` |
#' | `style` | `"default"` | `"default"`, `"clear"`, `"tinted"` |
#' | `font` | `"matched"` | `"matched"`, `"system"` |
#'
#' Use [glass_system_colors()] to look up color names. Choose the design
#' when building the page. To adjust a running app, see [update_glass_theme()]
#' for the settings that can change live. An argument of `NULL` leaves a setting
#' alone. When the user picks Auto, `input$glass_preset` stays
#' `"auto"`. Plot ink must use [glass_resolved_preset()], which is `"light"`
#' or `"dark"`.
#'
#' @section Migration:
#' See `vignette("migrating")` for [glass_audit()] and [glass_migrate()].
#' To keep the earlier design use `design = "classic"` and `preset = "light"`.
#' Replace `material = "clear"` with `intensity = 0.12`.
#'
#' @section Pitfalls:
#' * Fixed text colors can become hard to read in dark mode. See
#'   [glass_css_tokens()] or try
#'   `glass_theme(tokens = list(blur = "28px"))`.
#' * For transparent plots, pass `bg = "transparent"` to
#'   `renderPlot()`, or set `plot_surface = "opaque"` when the wallpaper
#'   makes the graphic hard to read. Color ink with [glass_plot_colors()].
#' * [observe_glass()] only watches `glass_toggle`, `glass_intensity`, and
#'   `glass_accent`. A custom id needs the matching `observe_glass_*()` helper.
#' * For shinyreact, name the theme:
#'   `glass_page_react(theme = glass_theme())`. An unnamed theme drops the
#'   CSS. `page_react_html()` has no `theme` argument; pass
#'   `extra_deps = glass_theme_dependencies()`.
#' * shinychat: `page_chat(theme = glass_theme())`. bslib `offcanvas()` uses
#'   the same material.
#' * Reduced transparency, increased contrast, and forced colors override
#'   the glass. [glass_flatten()] or `?glass_flatten=1` removes blur for
#'   screenshots and PDF.
#'
#' `vignette("shinyglass")` is this same recipe, installed with the package.
#'
#' @examples
#' inherits(glass_theme(preset = "auto", intensity = 0.5), "bs_theme")
#'
#' @seealso [glass_app()], [glass()], [glass_page()], [glass_theme()], [update_glass_theme()],
#'   [observe_glass()], [glass_intensity_slider()], [glass_plot_colors()],
#'   [glass_page_react()], [glass_flatten()]
"_PACKAGE"
