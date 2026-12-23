# Accessibility and verification

## Start with the page

Use real Shiny controls, unique IDs and visible labels. Set the language
on the page itself. The launcher preserves that language and the
server’s original input bindings. A chart also needs an alternative
description and, when the values matter, an accessible table.

``` r

library(shiny)
ui <- fluidPage(
  lang = "en",
  tags$main(
    h1("Waiting times"),
    sliderInput("bins", "Number of groups", 5, 40, 20),
    plotOutput("distribution"),
    h2("First ten observations"),
    tableOutput("sample")
  )
)
server <- function(input, output, session) {
  output$distribution <- renderPlot({
    hist(faithful$waiting, breaks = input$bins, main = "Wait between eruptions",
         xlab = "Minutes", ylab = "Observations")
  }, alt = "Most waits cluster around 55 or 80 minutes.")
  output$sample <- renderTable(head(faithful, 10))
}
shinyglass::glass_app(ui, server, controls = TRUE)
```

## Visitor preferences

The launcher follows system appearance. With `controls = TRUE`, a
visitor can open Appearance, try larger type, choose higher contrast,
reduce transparency, or use a lighter rendering mode. Set
`persist = TRUE` to store those choices on the device. Operating system
settings for reduced motion, reduced transparency, more contrast and
forced colors take precedence. Browser support for individual
preferences varies.

In Appearance, use arrow keys to select Auto, Light or Dark. Edits take
effect immediately. Close or press Escape to keep them. The curved arrow
undoes choices made during this visit to the panel, leaving app inputs
alone. At phone widths, tap the grabber or press Space when it has focus
to switch between the two heights. You can also drag down to dismiss.

Keep one obvious way to complete each action with a keyboard. In a
sidebar, Tab moves between fields, arrow keys select an item in a radio
group, and Space changes a checkbox. On a standard numeric range slider,
Tab reaches each endpoint separately. Arrow keys move by one step, Page
Up and Page Down move by ten, and Home and End go to the current limits.
The minimum cannot cross the maximum. Escape dismisses a phone sidebar
sheet and restores focus to the original button. Swiping is optional.

## Inspect an app while developing

Add
[`shinyglass::glass_diagnostics()`](https://ericrayanderson.github.io/shinyglass/reference/glass_diagnostics.md)
as a child of the UI. In Python, use
[`glass_diagnostics()`](https://ericrayanderson.github.io/shinyglass/reference/glass_diagnostics.md)
from shinyglass. Leave the launcher and server as they are. You can also
try **Inspect preview** in the [theme
designer](https://ericrayanderson.github.io/shinyglass/designer/index.html).

Choose **Inspect app** in a running session. Use the arrow keys to move
between tabs. The **Appearance** tab shows the requested and resolved
color modes. **Tokens** lets you search the CSS properties on the page
root. **Checks** samples up to 250 controls in the current viewport.
Choose a finding to focus its control. Check its name, target area and
surrounding spacing. Review the color pairs with your own content,
including hover and focus states. The tool skips uncertain pairs,
including text on an image or translucent surface. Use the pixel tests
below for those cases.

Under **Timing**, choose **Measure frames** and interact with the app.
The panel closes for the three-second sample. Choose **View results** to
return. The report gives the median, ninety-fifth percentile and longest
interval between browser animation callbacks. A 60 Hz display refreshes
roughly every 16.7 ms. Compare the same interaction on the same browser
and device. A slow interval can also be caused by the host or another
tab.

**Save report** downloads a local JSON file with the current appearance,
the latest check counts and the latest timing sample. Missing results
are marked `null`. The report excludes IDs, CSS values, URLs, input
values and page text. Remove the diagnostics button before sharing an
app if visitors don’t need it.

## What is tested

The target is [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/). The
following table describes the scope of automated evidence. Full
conformance depends on the application, its content and the technology
people use.

| Requirement | Evidence in the browser suite | Check in your app |
|:---|:---|:---|
| Text alternatives, 1.1.1 | Accessible names on native controls and decorative icons | Describe meaningful charts and images |
| Relationships, 1.3.1 | Groups, labels, headings and widget roles | Check reading order and table headings |
| Use of color, 1.4.1 | Checked states, weight and selected shape | Give series labels or distinct line styles |
| Contrast, 1.4.3 and 1.4.11 | Automated color rules and sampled pixels on rendered content | Test custom accents, photographs, menus and focus at both extremes of intensity |
| Resize and reflow, 1.4.4 and 1.4.10 | Larger text and layouts at 640 and 320 CSS pixels | Use actual browser zoom at 200% and 400% |
| Keyboard, 2.1.1 and 2.1.2 | Input changes, dynamic sliders, dialogs, panels and escape routes | Test every custom widget without a mouse |
| Focus, 2.4.3, 2.4.7 and 2.4.11 | Focus restoration, visible outlines, keyboard movement | Check both ends of a scrolling page with pinned controls |
| Pointer targets, 2.5.8 | Touch layouts and checks of target dimensions | Check dense controls and adjacent actions |
| Names and values, 4.1.2 | Range values, sidebar state, notifications and live updates | Listen for accurate names and avoid repeated announcements |

The [visual quality
workflow](https://github.com/ericrayanderson/shinyglass/actions/workflows/visual-qa.yaml)
runs the fixtures in Chromium, Firefox and WebKit. Download the gallery
artifact and open `index.html` to inspect the results. The report
includes screenshots, automated failures and rules that need human
judgment. The checks cover native Shiny and bslib examples as well as
the component gallery. A clean automated scan cannot certify an
application.

The live accent test samples the painted background on each side of nine
controls, including links, selected pages, and primary actions. It
compares both samples to the text color in light and dark appearances
across nine accents and Bootstrap 3, 4 and 5. Brand colors remain
available to charts. The text and action colors can differ from the raw
accent to preserve contrast. These samples cannot guarantee readability
against every photo, custom style, or user-supplied plot.

## Manual checks before deployment

1.  Follow the main task using only the keyboard. Move into and out of
    dialogs, popovers, menus and a full-screen card. Verify the focus
    ring remains visible as data loads.
2.  Test VoiceOver with Safari and a second screen reader on the
    platforms you support. Confirm input names, updates, table structure
    and errors.
3.  At 400% zoom, check that text wraps and that only genuinely
    two-dimensional content such as maps or tables scrolls horizontally.
4.  Change the system appearance while the app is running. Check the
    least legible part of a moving background, then turn on reduced
    transparency and forced colors where available.
5.  Try the app on a real phone, including rotation, the on-screen
    keyboard and the browser address bar. See the [device test
    guide](https://github.com/ericrayanderson/shinyglass/blob/main/frontend/DEVICE-TESTS.md).
