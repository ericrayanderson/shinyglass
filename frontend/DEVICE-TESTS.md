# Testing the touch dashboard

First test a standard app with `shinyglass::glass_app(ui, server)`. This
enables phone tabs and sheets for supported pages by default. Use
`inst/examples/touch-dashboard.R` for additional gestures and tablet layouts.
To customize the behavior of a navbar use `header = glass_mobile()`.
In a scrolling page put the
helper just before `glass_navigation_stack()`. Add `swipe = TRUE` or
`haptics = TRUE` separately. The requested vibration lasts 8 ms on supported
devices. System motion preferences take priority. App authors can retain
inline navigation or inline sidebars independently.

## Browser coverage

From `inst/scripts/browser`, run `npm ci`, install the Playwright browsers
and run the following command with the R package dependencies installed.

```sh
RUN_MOBILE=1 GLASS_BROWSERS=chromium,firefox,webkit npx playwright test mobile.spec.js
```

The tests use real Shiny sessions with touch emulation. They check phone
widths down to 320 px, rotation, desktop restoration, focus return, tab
updates from the server, sidebar state, swipes and overflow. CI saves the
screens for each engine.

## Physical devices

Use a physical iPhone with mobile Safari and an Android phone with Chrome
in portrait. Connect them to a workstation running Appium with the XCUITest
or UiAutomator2 driver and Node 22+. Serve the test app on a trusted private
network reachable from each device. Keep Appium bound to localhost.

```r
pkgload::load_all()
shiny::runApp("inst/examples/touch-dashboard.R", host = "0.0.0.0", port = 3953)
```

```sh
DEVICE_UDID="$IPHONE" node tools/device-qa.mjs ios http://workstation.local:3953
DEVICE_UDID="$ANDROID" node tools/device-qa.mjs android http://workstation.local:3953
```

The runner uses W3C WebDriver clicks, verifies reactive changes, target
heights, re-entry and overflow, and writes device screenshots and JSON to
`device-results/`. It omits the UDID from the report. Run the following
manual checks on the same devices and record OS build, browser version,
device model and observations with the evidence.

- Change the date while the software keyboard is visible. Check focus,
  dismissal, landscape, safe areas, text scaling and the home indicator.
- Enable VoiceOver or TalkBack. Confirm the drawer name, checked trail,
  page name, live counts and order of the controls. Dismiss using Done.
- Test reduced motion, high contrast and reduced transparency where offered.
- Use a short swipe on the plot and a long swipe on empty panel space.
  The plot must remain interactive and only the panel swipe changes pages.
- Record scrolling and turning the phone in the device performance inspector.
  Check for dropped frames, scroll jumps and repeated plot draws after idle.

Physical runs require hardware. A browser-engine pass alone cannot certify
these checks or the device's vibration, screen reader and keyboard behavior.
