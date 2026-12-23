# Frontend maintenance

Edit the numbered files in this directory. The numeric prefix fixes cascade
and initialization order. The runtime and optics folders each share a
private closure. Keep shared entry points on `window.shinyglass` so a
second installed copy of a module is unnecessary. Build complete files
before linting. The catalog drives both languages' token metadata and scene
labels.

Run from the repository root using Python 3.12 with the `dev` dependencies
from `python/pyproject.toml` and Node 24.

```sh
python tools/frontend.py
python tools/overlay.py
python tools/portable.py
(cd inst/scripts/browser && npm ci && node assets.mjs)
python python/scripts/vendor_assets.py
python tools/frontend.py --check
python tools/overlay.py --check
python tools/portable.py --check
python tools/gallery.py --check
python tools/api_parity.py
cd inst/scripts/browser
node assets.mjs --check
npx playwright install chromium
npx playwright test
```

Commit generated assets with their source. The R tarball and Python wheel
do not need a Node runtime. The R package still compiles theme Sass through
bslib so host variables and fonts survive composition.

## Runtime contract

[The live protocol](PROTOCOL.md) and the installed JSON schema come from
`tools/frontend.py`. Both adapters check their function signatures and
validation against this schema. Public Shiny named handlers receive
messages at startup and after a reconnect. A namespaced listener observes
only glass messages as a fallback. A weak set prevents the same update
object from running twice. Do not assign to the host message handler.

The early head script sets `data-glass-*` on the document root before
paint. The runtime reads that state, owns media listeners and input
bindings, and exposes setters. The optics bundle applies progressive
enhancements when supported. The Shiny message type is `shinyglass`.
Each update is a partial object using the arguments of
`update_glass_theme()` except session. Missing fields retain their current
state. A string remains a legacy preset message. The resolved appearance
travels back through `glass_resolved_preset`. New fields must work when
absent, survive reconnect, and be tested with a namespaced input.

## Compatibility

Keep old calls working through 1.x. Document replacements and warn for at
least one minor release before removing an API in a major release. Keep
legacy message handling until both the R and Python adapters have migrated.
Use component classes prefixed with `sg-` for new markup and scope all
optional styles to a material, component, or design. Never change a host's
input IDs or infer a user's appearance preferences from sensitive data.

## Browser checks

Run `Rscript tools/lint.R` at the repository root. Then run these commands
inside `inst/scripts/browser`. Node 24 is used for linting and minification.

```sh
npm ci
node lint.mjs
node assets.mjs --check
npx playwright install --with-deps chromium firefox webkit
RUN_GALLERY=1 GLASS_BROWSERS=chromium,firefox,webkit npx playwright test gallery.spec.js quality.spec.js regression.spec.js --workers=2
```

The size report and budgeted files go into `frontend/dist`. Both language
packages ship readable scripts alongside the minified runtime. The Bootstrap
overlay requires the host framework. Use `web/glass.css` for standalone pages.
The audit artifacts include screenshots, automated failures and unresolved
manual checks. Inspect those checks before claiming conformance.

Only Chromium on Linux has pixel baselines and CDP heap counters. Use
`RUN_GALLERY=1 npx playwright test regression.spec.js --update-snapshots`
on Linux after intentional visual changes. Review the image diff, including
the gallery outside the fixed crop. For a longer test set
`GLASS_STRESS_ROUNDS=250`. Each round renders 120 cards, inserts 1,000
table rows, updates the card content and removes the nodes. The median
update limit is 1.5 seconds on CI, with less than 16 MiB retained heap
growth and fewer than 100 additional listeners after collection. These
are regression ceilings, not target interaction times.

WebKit on Linux does not test Safari on an iPhone. For release checks,
open the gallery and dashboard on physical iOS and Android devices. Exercise
the software keyboard, rotation, safe areas, voice navigation, increased
text size and reduced motion. Record OS and browser versions with
screenshots and any differences from automation.

### Local optics

`glass_lens()` uses CSS plus a cached SVG displacement map on supported
backdrops. The cache key covers width, height, corner radius and profile.
The top eight visible surfaces share a pool of SVG filters. Only those
surfaces are resize-observed. Nested lenses combine their fills and reuse the
outer blur. The displacement is deliberately small in the center.

Image lenses load a separate dependency. The luminance and standard deviation
of a 16 by 16 sample drive opacity. The experimental renderer accepts a
decorative image, draws it once on a shared WebGL context and copies a frame
to the lens. The image is displayed under its original controls. Per-frame
screen capture, device tilt and remote sampling services are unnecessary.
No sample leaves the page. Cross-origin restrictions or GPU failure leave
the CSS image path usable. Light mode and accessibility overrides disable
both texture and displacement.

Use `GLASS_BROWSERS=chromium,firefox,webkit npx playwright test lens.spec.js`
from `inst/scripts/browser` to check corner geometry, optical symmetry,
resize invalidation, fallback, luminance adaptation and reduced transparency.

The Bootstrap 3 and 4 overlay uses the same material and control sources as
the full theme. `tools/overlay.py` combines the Bootstrap-independent modules
with `legacy/` and compiles them using the development libsass dependency.
The installed R package reads the generated CSS directly.

## Production delivery

Run `node assets.mjs` in `inst/scripts/browser` after rebuilding the
JavaScript sources and before vendoring the wheel. This writes the
distributed scripts to `inst/js/min` and measures compressed size. Keep the
full readable scripts alongside them. CI runs `node assets.mjs --check`,
then records the actual script responses from a fresh Shiny page.
Count the core, optics and mobile scripts together with their final newlines.
The default path must stay under 110,000 bytes raw and 35,000 bytes gzip.
The preference API and system listeners are always available in this path.
The extra appearance dialog ships only when `controls` is enabled.
The image lens dependency ships its loader and renderer in a shared
directory. Relative URLs and an inherited script nonce also work in
a directory exported with htmltools. The original UI remains usable
when the browser declines to render the decorative image.


## Parallel browser fixtures

The Playwright configuration uses `adoption-hosts.js` to start the
standard Shiny and bslib fixture at port 3955 and separate applications
for each legacy Bootstrap or dashboard stack. Shiny maps resource paths
per process. Sharing the same name and version across incompatible
dependency directories can return a 404 for the Selectize scripts. When
adding a host to the matrix, route it through the shared URL helper.

For modal edits, register `watchAlias(page)` before navigating. Use
`openStationDialog(page)` to wait for Bootstrap's focus transfer and
check the bound field. Verify the edit left the browser before saving,
then assert the new value appears in the server-rendered heading.

## Portable delivery

Run `python tools/portable.py` before vendoring the Python assets. It
compiles the same `30-surfaces.scss` mixins used by the application into
the HTML package, R, Quarto and a local Shinylive example. The build has
an 8.5 kB gzip limit. Check generated files with
`python tools/portable.py --check`. Pack the HTML distribution with
`npm pack ./web`. To install the Quarto formats from a checkout, zip
`_extensions` and run `quarto add path/to/extension.zip` in a project.

The portable workflow renders both Quarto formats and runs a real WebR
session. From the repository root run `Rscript tools/prepare_portable.R`.
From `inst/scripts/browser`, run
`RUN_STATIC_R=1 RUN_PORTABLE_SITES=1 GLASS_BROWSERS=chromium,firefox,webkit npx playwright test portable.spec.js`.
Use `RUN_PYTHON=1` to include a Python app installed from a wheel.
For Firefox install Selenium 4 and geckodriver, or allow Selenium Manager
to locate the driver. Firefox under Playwright can repeatedly reload the
service worker registration page. The WebR test launches the same Firefox
binary with WebDriver for that interaction only.

## Public quality report

The current browser workflow stores a detailed report with its test artifacts.
The [public report](https://ericrayanderson.github.io/shinyglass/quality/)
contains aggregate measurements and four fixed screenshots from the gallery.
It includes the commit and workflow link for the measurements. On main, a
successful report check updates the `quality/` directory on the Pages branch.
The site build preserves that directory. Publishing uses only the dedicated
report artifact. Never serve the raw traces, bookmark URLs or session logs.

To reproduce the report, extract the artifacts named
`gallery-screenshots-audits-and-sizes` into `reports/` and
`shiny-integration-and-benchmark` into `sessions/`. Supply the commit used
by the run. The output folder must be empty.

```sh
python tools/quality_dashboard.py frontend/dist/quality \
  --results reports/inst/scripts/browser/test-results \
  --sizes reports/frontend/dist/sizes.json --sessions sessions \
  --revision "$(git rev-parse HEAD)"
cd inst/scripts/browser
RUN_REPORT=1 GLASS_BROWSERS=chromium,firefox,webkit npx playwright test report.spec.js
```

A missing audit, engine, PDF sample or gallery screenshot interrupts the
build. The dashboard separates unresolved axe rules from measured contrast
samples. Those samples cover specific labels and controls, and are only one
part of a manual review.

## Shared token values

Edit the base custom properties in `styles/00-foundations.scss`, the plot
panel in `11-widgets.scss` or the photo wash in `17-scenes.scss`. The
catalog identifies which properties are public. Running
`python tools/frontend.py` generates `R/glass-packs.R` and
`python/src/shinyglass/_packs.py` with matching defaults. The packages
use those files for Sass defaults, JSON exchange and the token browser.
These base values precede scene, intensity, brand and accessibility overrides.
