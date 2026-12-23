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

### One-hour comparison

[Full time series](session-hour.json) from revision `f1c8cc2` used the same
software versions as the 120-cycle run. Each app ran on its own loopback
port in a separate R process. The browser had a 1200 by 960 CSS pixel
viewport with reduced motion. Other browser tests ran on the host during
this session. Use this run to compare retained browser state.

After 10 warmup cycles, the same two pages ran 1,520 more cycles in 3,603
seconds. Each cycle replaced the card. Every fifth cycle also edited the
module's title, and every eighth cycle opened and closed a modal and
switched appearance. Measurements used Chromium's DOM counters and
JavaScript heap usage after garbage collection.

| Browser counter | Glass at warmup | Glass at end | Change | Plain at warmup | Plain at end | Change |
|---|---:|---:|---:|---:|---:|---:|
| Nodes | 1,888 | 2,192 | +304 | 3,460 | 275,844 | +272,384 |
| Event listeners | 317 | 317 | 0 | 260 | 5,390 | +5,130 |
| JS heap in bytes | 5,628,540 | 7,657,832 | +2,029,292 | 5,280,956 | 30,595,316 | +25,314,360 |

The glass app began with more event listeners. Its sampled count ranged
from 317 to 320. The two final samples have the same cycle number because
a regular sample fell at the end of the run, just before the final settling
period. Heap measurements vary even when a page is idle.

Chromium's node count includes objects outside the visible document. To
check which interactions change this count, run the controls and typing
separately. Each command replaces the previous test output unless you use
a different output directory.

```sh
RUN_SOAK=1 SOAK_ROUNDS=80 SOAK_ACTIVITY=controls npx playwright test soak.spec.js --output=results-controls
RUN_SOAK=1 SOAK_ROUNDS=80 SOAK_ACTIVITY=text npx playwright test soak.spec.js --output=results-text
```

In follow-up runs at revision `954ba00`, [80 replacements without typing](session-controls.json)
added zero nodes, elements or listeners to the glass app. The plain app
added 14,320 nodes, 80 elements and 270 listeners. In a separate run,
[80 edits to the same text field](session-text.json) added 80 counted nodes
in each app and zero attached elements or listeners. This is consistent
with the 304 title edits in the long run. The counts alone do not tell us
what retained each node. These results describe this fixture and do not
guarantee the same behavior for other inputs or plugins.
