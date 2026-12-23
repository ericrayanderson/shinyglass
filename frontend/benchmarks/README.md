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
