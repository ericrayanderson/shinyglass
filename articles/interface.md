# Designing a glass interface

For an existing app, replace `shinyApp(ui, server)` with
`shinyglass::glass_app(ui, server)`. Run the unchanged UI at both
desktop and phone widths before choosing which parts to customize.

Build a page in layers. Start with a neutral background. Place charts,
tables and long passages on stable surfaces. Float the small number of
controls that a person needs while reading. Changing the data should
leave the controls in place.

## A page people can scan

``` r

library(shiny)
library(bslib)
library(shinyglass)

ui <- page_navbar(
  title = "Routes",
  nav_panel("Today", icon = glass_icon("chart"),
    layout_sidebar(
      sidebar = sidebar(selectInput("trail", "Trail", c("River", "Marsh"))),
      card(card_header("Visits by hour"), plotOutput("hourly"))
    )),
  nav_panel("Log", icon = glass_icon("list"), tableOutput("observations"))
)

ui <- glass(ui, controls = TRUE)
```

The runnable example in `inst/examples/touch-dashboard.R` includes real
input bindings and simulated trail counts. Resize the page to try the
sidebar sheet, three destinations and a compact heading. By default a
short, simple navbar becomes a bottom bar on phones. Prefer two to five
frequent destinations with clear labels. Put actions inside the
appropriate page.

When you scroll, the title contracts and moves to the center if space
permits. Each top-level phone tab remembers its page position while you
move between tabs. Tap the active tab again to return to the top. Nested
panels keep their own scrolling behavior.

Menus, custom controls and complex navigation keep their original
layout. Use `mobile = FALSE` in the launcher to keep an existing mobile
layout. Use `header = glass_mobile(swipe = TRUE)` to opt into gestures.
No additional widget is needed for automatic navigation or sheets.

## Materials

| Purpose | Suggested element | Detail |
|:---|:---|:---|
| Background | `glass_surface(material = "canvas")` | Neutral, quiet and square to the viewport |
| Data and text | bslib card or `"content"` | Opaque background, shared ink, generous padding |
| Group within a card | `"subtle"` | A small tonal step without another blur |
| Navigation or filters | [`glass_toolbar()`](https://ericrayanderson.github.io/shinyglass/reference/glass_toolbar.md) or `"regular"` | Diffusion and a restrained edge |
| Media controls | `"clear"` | Use over rich imagery only with enough contrast |
| Temporary choices | [`glass_sheet()`](https://ericrayanderson.github.io/shinyglass/reference/glass_sheet.md) or `"elevated"` | More separation and a clear exit |
| Primary action | `"prominent"` | A single strong accent with contrasting ink |
| Isolated widget | `"plain"` | Suppresses local glass effects |

Prefer the regular material for text. To group several controls in one
refracting surface, use a single
[`glass_lens()`](https://ericrayanderson.github.io/shinyglass/reference/glass_lens.md).
Its image renderer is experimental. A blocked image, reduced
transparency or a device without WebGL must still leave every action
identifiable.

## Controls in an existing app

Choose the native Shiny input by meaning. Its ID, value, keyboard events
and server update functions stay the same when you apply the theme.

| Existing control | Adaptive presentation |
|:---|:---|
| A single [`checkboxInput()`](https://rdrr.io/pkg/shiny/man/checkboxInput.html) in a sidebar or form | A labeled switch row |
| [`checkboxGroupInput()`](https://rdrr.io/pkg/shiny/man/checkboxGroupInput.html) | Multiple independent check marks |
| Two to four inline [`radioButtons()`](https://rdrr.io/pkg/shiny/man/radioButtons.html) choices | A segmented control |
| Standard [`sliderInput()`](https://rdrr.io/pkg/shiny/man/sliderInput.html) | A labeled track with a thumb that catches light when dragged |
| [`actionButton()`](https://rdrr.io/pkg/shiny/man/actionButton.html) or [`downloadButton()`](https://rdrr.io/pkg/shiny/man/downloadButton.html) | A rounded action with a quiet fill |
| `actionButton(class = "btn-primary")` | A tinted primary action with contrasting text |
| [`selectInput()`](https://rdrr.io/pkg/shiny/man/selectInput.html) | A field with the selected option marked in the menu |

Use short labels for inline choices. Keep longer lists vertical. Give a
single action visual priority in a group. Use a button group or a
toolbar when related controls operate on the same content. An explicit
`btn-danger` continues to signal a destructive action. If exporting is
the main task, use
`downloadButton("report", "Save PDF", class = "btn-primary")`. A
[`downloadLink()`](https://rdrr.io/pkg/shiny/man/downloadButton.html)
stays a text link. Filled and outlined buttons use paired text and
background colors so the label stays readable over a changing plot.

## Typography, rhythm and color

Use one large page title, a short heading per group and one dominant
number per metric. Keep units smaller than values. A metric needs both a
label and a unit. Include a time window when it changes the meaning.

| Reference | Default | Guidance |
|:---|:---|:---|
| `--sg-step` | 0.5 rem | Space related controls by one step |
| `--sg-pad` | Two steps | Inset content by at least the surrounding gap |
| `--sg-radius` | Up to 1.625 rem | Outer corners of an adaptive surface |
| `--sg-inner` | Outer radius minus padding | Align nested corners |
| Body | 1 rem | Inherit the host font, use 1.5 line height |
| Labels | 0.875 rem | Use readable muted ink |
| Metrics | 1.6 to 2.6 rem | Use tabular figures and scale with width |
| Touch targets | 44 CSS pixels or more | Keep adjacent actions separate |

The icon library uses original 24-unit paths in a single stroke style.
Use
[`glass_icon_names()`](https://ericrayanderson.github.io/shinyglass/reference/glass_icon.md)
for the current list. The default icon is decorative. Pair it with a
visible label. Give a standalone image an accessible name. Use a text
alternative, weight, shape or position to reinforce any meaning conveyed
by color. Add explicit units and exact values next to small charts.

## Motion and scroll edges

The adaptive design follows the [iOS 27.3 SwiftUI release
note](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27_3-release-notes)
about the [soft scroll
edge](https://developer.apple.com/documentation/swiftui/scrolledgeeffectstyle/soft).
A graduated blur separates pinned controls from a scrolling page. It
recedes at the end of the content. The selection pill moves under fixed
labels while a running transition can be interrupted by another tap.
These are browser implementations. System graphics, font metrics and
vibration support vary by device.

Set `scroll_edge = FALSE` to omit the boundary. Reduced motion
suppresses movement independently of contrast. Use
`performance = "light"` for a lower rendering cost, or
`design = "minimal"` for solid surfaces. Use
`glass_theme(design = "classic", preset = "light")` to retain the
earlier look.

## Further reading

- Apple’s [Liquid Glass
  overview](https://developer.apple.com/documentation/technologyoverviews/liquid-glass)
  illustrates how to group actions above edge-to-edge content. A Shiny
  navigation bar follows the same principle. The group receives the
  material and individual labels stay sharp.
- Apple’s
  [materials](https://developer.apple.com/design/human-interface-guidelines/materials),
  [tab
  bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
  and
  [toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
  describe the design goals.
- [Adopting Liquid
  Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)
  covers grouping, concentricity and scrolling.
- The guidance on
  [toggles](https://developer.apple.com/design/human-interface-guidelines/toggles),
  [sliders](https://developer.apple.com/design/human-interface-guidelines/sliders)
  and
  [buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
  explains switch rows, interaction feedback and action prominence.
- [Device
  checks](https://github.com/ericrayanderson/shinyglass/blob/main/frontend/DEVICE-TESTS.md)
  describe the browser and hardware test procedures.
