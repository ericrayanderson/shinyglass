# Contributing to shinyglass

## Keeping the R and Python packages in step

The repository holds the R package and the Shiny for Python package in
`python/`. They share the SCSS and JavaScript, and they aim to expose
the same functions with the same argument names.

Two checks run in CI (the Python workflow):

- **Vendored assets.** `python/scripts/vendor_assets.py` copies the
  shared SCSS and JavaScript into the Python package. CI re-runs it and
  fails if the committed copy is out of date.
- **API parity.** `tools/api_parity.py` compares the exports in
  `NAMESPACE` with `__all__` in `python/src/shinyglass/__init__.py`,
  then compares argument names for functions found on both sides. R’s
  `inputId` matches Python’s `id`, `class` matches `class_`, and `...`
  matches `*args` or `**kwargs`. Python arguments that start with an
  underscore are ignored.

Run the parity check locally from the repository root:

``` sh
python tools/api_parity.py
```

### When you add or change an R export

1.  Draft the Python version:

    ``` sh
    python tools/draft_python_wrapper.py glass_plot_surface_input
    ```

    This prints a function stub with the R argument names and simple
    defaults. It is only a starting point. Read the R function, write
    the body by hand, add type hints and a docstring, and export it from
    `__init__.py`.

2.  Add a test under `python/tests/`.

3.  Run `python tools/api_parity.py` and `pytest` in `python/`.

If a function or argument should exist on only one side, add it to
`tools/api-parity-allow.toml` with a short reason. Examples are helpers
for R only packages such as ggplot2, gt, DT, or shinyreact. The check
also fails when an allow list entry is no longer needed, so remove
entries once the missing side is added.

## Update the app gallery

Each starter has an R app in `inst/starters` and a Python app in
`python/src/shinyglass/starters`. The same UI and server must run with
either launcher. Use sample data that can appear in public screenshots.

After changing a starter, install both packages from the checkout. Run
the starter tests with all three Playwright browsers installed. Use a
new output directory, wait for all app pairs to pass and generate the
gallery with ImageMagick on the path.

``` sh
cd inst/scripts/browser
npm ci
SG_USE_INSTALLED=true RUN_STARTERS=1 GLASS_BROWSERS=chromium,firefox,webkit \
  npx playwright test starters.spec.js --workers=2 --output=/tmp/paired
cd ../../..
python tools/gallery.py --captures /tmp/paired
python tools/gallery.py --check
```

The public previews use lossless WebP versions of the Chromium captures.
The README uses three original PNGs from the same run. For text-only
catalog updates run `python tools/gallery.py` without the capture flag.

From the root, run `npm ci --prefix figma && npm test --prefix figma` to
build the optional design kit. Then run `python tools/studio.py` to
stage the preview assets. Run
`RUN_DOCS=1 npx playwright test docs.spec.js` in `inst/scripts/browser`
to check the previews, actual downloads, copy controls and keyboard
access. To preview the site with search, run
[`pkgdown::build_site_github_pages()`](https://pkgdown.r-lib.org/reference/build_site_github_pages.html)
in R, then run these commands at the project root.

``` sh
python tools/studio.py --site docs
python tools/site_search.py
python tools/site_links.py
python -m http.server --bind 127.0.0.1 --directory docs
```

The link check treats `docs/` as the whole deployed site. The visual QA
job publishes the quality page independently.

## Community examples

To suggest an example, open an issue with a public source link, the
license, a short description of the app and the smallest change that
applies the theme. To share just a profile, export it in the designer
and paste the JSON in a code block. Use sample data you can publish.
Leave private links, credentials and personal information out of all
examples. Credit the authors and identify any changes to their work.

The first examples are adaptations of the GPL-3 apps in
[inst/shinyapps](https://github.com/ericrayanderson/shinyglass/tree/main/inst/shinyapps).
To update them, install the R dependencies listed in the corresponding
`inst/examples/dreamrs-*.R` files. The capture script runs three apps
with their actual data and checks the outputs, controls and screenshots.
Run from the repository root.

``` sh
npm ci --prefix inst/scripts/browser
(cd inst/scripts/browser && npx playwright install chromium)
Rscript inst/scripts/capture-dreamrs-screenshots.R
```

The results go to `pkgdown/assets/community/images`. Keep
`examples.json`, the profiles under `presets` and the assertions in
`inst/scripts/browser/community.spec.js` in sync. Compare each image
with the running app. Keep all controls visible and use the original app
configuration apart from the documented profile. The GitHub dashboard
requires a live service and stays out of the captures.

## Trail guide walkthrough

The
[walkthrough](https://ericrayanderson.github.io/shinyglass/walkthrough/index.html)
records two live R apps in Chromium. To review the composition, install
FFmpeg, the R development dependencies and Playwright as above. From
`inst/scripts/browser`, run the following commands.

``` sh
node walkthrough.mjs test-results/proof
node walkthrough.mjs test-results/film ../../../pkgdown/assets/walkthrough/trail-guide.mp4
RUN_DOCS=1 npx playwright test docs.spec.js -g walkthrough
```

The first call captures sample frames. The second records the complete
45 seconds, using the existing narration as its soundtrack. You can also
supply a new audio file with the same timing. Review both video formats
and the poster in `test-results/film` before copying them to
`pkgdown/assets/walkthrough`. Update the transcript, captions and test
if you change the timing or what the viewer sees.
