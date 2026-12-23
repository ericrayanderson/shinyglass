# Adapt a page to touch and small screens

Adaptive themes already include automatic navigation and sidebar sheets.
To customize them, place this once inside a page, for example in
`page_navbar(header = glass_mobile())`. At phone widths a simple navbar
or
[`glass_navigation_stack()`](https://ericrayanderson.github.io/shinyglass/reference/glass_toolbar.md)
becomes a bottom bar. Menus, custom links and controls retain the
original navigation. A collapsible bslib sidebar can open as a bottom
sheet. A single top-level
[`shiny::sidebarLayout()`](https://rdrr.io/pkg/shiny/man/sidebarLayout.html)
with a standard sidebar form and main panel gets a Controls button on
phones. The original inputs keep their IDs, bindings and values. Changes
take effect immediately. Use Close or Escape to dismiss a sheet. On
larger sheets, tap the handle or press Enter on it to switch between
medium and full heights. Horizontal navigation gestures and vibration
are opt-in.

## Usage

``` r
glass_mobile(
  title = NULL,
  navigation = c("auto", "bottom", "inline"),
  sidebar = c("sheet", "inline"),
  swipe = FALSE,
  haptics = FALSE,
  sticky = TRUE,
  installable = FALSE
)
```

## Arguments

- title:

  Optional large heading that contracts as content scrolls.

- navigation:

  Use the bottom bar automatically for two to five panels, allow a
  scrollable bottom bar for longer lists, or keep tabs inline.

- sidebar:

  Use a sheet on supported phones or keep the original layout.

- swipe:

  Enable horizontal navigation on unoccupied panel areas.

- haptics:

  Request a short vibration for taps on supported devices.

- sticky:

  Pin the first
  [`glass_toolbar()`](https://ericrayanderson.github.io/shinyglass/reference/glass_toolbar.md)
  when scrolling.

- installable:

  Link a web app manifest and icons created by
  [`glass_install_files()`](https://ericrayanderson.github.io/shinyglass/reference/glass_project.md).
  Requires those files in the app's public directory. See
  [`glass_project()`](https://ericrayanderson.github.io/shinyglass/reference/glass_project.md)
  for a complete mobile starter.

## Value

Page configuration and an optional heading. Include once per page.

## Examples

``` r
bslib::page_fluid(
  theme = glass_theme(),
  glass_mobile("Weather"),
  glass_navigation_stack(bslib::nav_panel("Today", "Clear"),
                         bslib::nav_panel("Week", "Cloudy"))
)
#> <div class="container-fluid">
#>   <div class="sg-mobile-options" hidden data-navigation="auto" data-sidebar="sheet" data-swipe="false" data-haptics="false" data-sticky="true"></div>
#>   <h1 class="sg-heading">Weather</h1>
#>   <div class="sg-stack">
#>     <div class="tabbable">
#>       <ul class="nav nav-tabs" data-tabsetid="7526">
#>         <li class="active">
#>           <a href="#tab-7526-1" data-toggle="tab" data-bs-toggle="tab" data-value="Today">Today</a>
#>         </li>
#>         <li>
#>           <a href="#tab-7526-2" data-toggle="tab" data-bs-toggle="tab" data-value="Week">Week</a>
#>         </li>
#>       </ul>
#>       <div class="tab-content" data-tabsetid="7526">
#>         <div class="tab-pane active" data-value="Today" id="tab-7526-1">Clear</div>
#>         <div class="tab-pane" data-value="Week" id="tab-7526-2">Cloudy</div>
#>       </div>
#>     </div>
#>   </div>
#> </div>
```
