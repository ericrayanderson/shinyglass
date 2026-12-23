# Appearance cost

Two headless Chromium 156 runs on Linux x64 with R 4.5.0, Shiny
1.16.1 and bslib 0.12.0 used a 1440 by 900 viewport, two plots based on
20,000 observations and a 50-row table. Each variant had three rotated
rounds with ten measured updates per round after warm-up. Numbers are
milliseconds from Playwright click through Shiny idle and two animation
frames. See the adjacent reports for raw samples. The classic run included
other test activity and the adaptive run used an isolated checkout.
Compare variants **within** each run. This is software rendering on a
shared CPU, with no measurement of mobile GPU performance.

| Run | Design | Median | 95th percentile |
|---|---|---:|---:|
| A | Plain bslib | 147 | 225 |
| A | Classic | 838 | 1711 |
| A | Classic without tint, specular, nav morph or ambient motion | 855 | 1275 |
| B | Plain bslib | 152 | 175 |
| B | Adaptive | 247 | 283 |
| B | Adaptive with light rendering | 191 | 360 |

In this workload, disabling motion alone left substantial cost. Light
rendering had the lowest themed median and a longer tail than adaptive.
For dense dashboards start with adaptive and measure on the target hardware.

Run in `inst/scripts/browser` after installing development dependencies.

```sh
RUN_SHINY_TESTS=1 RUN_BENCHMARK=1 npx playwright test benchmark.spec.js
RUN_SHINY_TESTS=1 RUN_BENCHMARK=1 BENCHMARK_DESIGN=1 npx playwright test benchmark.spec.js
```

Each command writes `test-results/benchmark.json`. Save it before the next run.

## Session stability

Run two independent Shiny servers and compare the same dynamic UI.
Each cycle replaces a bslib card containing a text field, Selectize and
a two-handle slider. The test also opens and dismisses a modal, changes
appearance and edits a module input at regular intervals. Chromium
collects garbage after warmup and at the end. The counters include
browser work, so the test limits absolute growth in nodes and listeners
as well as the difference in heap growth against stock bslib.

```sh
cd inst/scripts/browser
RUN_SOAK=1 SOAK_ROUNDS=80 npx playwright test soak.spec.js
RUN_SOAK=1 SOAK_SECONDS=3600 npx playwright test soak.spec.js
```

Each run saves a time series in `test-results/*/session.json`. For a
long run use an uninterrupted browser on a machine with enough memory for
both apps. The control app can accumulate detached elements.

For bookmark and PDF checks install Poppler (`pdftotext` and `pdftoppm`),
then run the following from the browser directory.

```sh
RUN_SESSIONS=1 GLASS_BROWSERS=chromium,firefox,webkit npx playwright test session.spec.js
```

The test opens each URL and server bookmark in a new tab. The Chromium
print check reads the text and measures the rasterized header contrast
with the app set to dark appearance.

In the [120-cycle comparison](session.json), the glass app added 24 DOM
nodes and no listeners after the first 10 warmup cycles. Plain bslib
added 21,504 nodes and 405 listeners. This measures the specific controls
and modal in the test fixture. The runtime cleans up discarded plugins
that keep global listeners. It cannot do this for an arbitrary widget.
Both sessions ran in Chromium 156 on Linux with R 4.5.0, Shiny 1.16.1
and bslib 0.12.0.
