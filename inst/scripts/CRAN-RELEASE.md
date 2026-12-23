# Releasing shinyglass 1.0.0

## Before submission

Start on the release commit of `main`. Keep `CRAN-SUBMISSION` at its previous
value until an actual submission. The R source archive excludes this guide,
the web tools, the Python wheel, the optional visualization package, local
plot files and the hosted demo projects.

1. Compare `DESCRIPTION`, `NEWS.md`, the migration vignette, `python/pyproject.toml`,
   `python/src/shinyglass/_version.py`, `web/package.json`, the Quarto extension
   and `extras/shinyglassviz/DESCRIPTION`. Check both the companion's version
   and its minimum shinyglass dependency.
2. Review the R package checks, bslib matrix, Python wheels, visual tests
   and the published documentation. Check the previous CRAN version and
   reverse dependencies on [the package page](https://cran.r-project.org/package=shinyglass).
   For the publication date in `cran-comments.md`, use the page's **Published**
   field or `Date/Publication` in the published source package. The date in
   `CRAN-SUBMISSION` records the earlier upload.
3. Reproduce the local checks below with the current R release, the package
   dependencies, devtools, spelling, urlchecker, HTML Tidy, LaTeX and qpdf.
   Run from the repository root. The tarball goes in the parent directory.

```sh
Rscript -e 'devtools::document()'
Rscript -e 'testthat::test_local(stop_on_failure = TRUE)'
Rscript -e 'spelling::spell_check_package()'
Rscript -e 'urlchecker::url_check()'
Rscript tools/lint.R
python tools/frontend.py --check
python tools/api_parity.py
git diff --exit-code
Rscript -e 'pkgbuild::build(".", dest_path = "..", manual = TRUE)'
R CMD check --as-cran ../shinyglass_1.0.0.tar.gz
qpdf --check shinyglass.Rcheck/shinyglass-manual.pdf
```

4. Inspect the check log, package size and files in the archive. Check that
   both HTML and PDF manual validation ran and passed. R can skip HTML
   validation when Tidy is unavailable. Verify the source build starts
   from a clean checkout. If the time service is
   unreachable, compare the file timestamps in the archive to a separate
   present UTC clock. Record the actual check results and test environments
   in `cran-comments.md`. Refresh the count of recent updates if it changes.
5. Use the [device checklist](../../frontend/DEVICE-TESTS.md) to separate
   browser coverage from tests on a physical phone. Report which devices
   were tested and anything still unverified.

## Submit to CRAN

Check the [submission portal](https://cran.r-project.org/submit.html) before
uploading. CRAN announced maintenance from December 22, 2026 to January 7,
2027. If the portal is closed, keep the checked source and recheck the
release commit when it reopens.

Run this once in an interactive R session in the package directory.

```r
devtools::submit_cran()
```

The function builds the source with `manual = TRUE` and prompts for the
maintainer address and submission. Follow the CRAN confirmation link sent
to the maintainer. Verify receipt and inspect `CRAN-SUBMISSION` before
committing that record. A local build or a clean test run alone does not
indicate that CRAN received or accepted an upload.

## Publication is a separate step

* After CRAN acceptance, verify `install.packages("shinyglass")` on a clean
  library. Update the README install example and publish the R release from
  the accepted revision. The normal R tag is `v1.0.0`.
* Publishing an R release can also run the Connect Cloud deployment workflow.
  Check the intended target and credentials first. The shinyapps.io workflow
  is manual and starts in dry-run mode.
* Verify installed Python examples and the wheel built from its source
  distribution. A separate `py-v1.0.0` release triggers the PyPI workflow.
  Update Python installation instructions once the package is available.
* The npm package, Quarto extension, Figma plugin and shinyglassviz have
  independent distribution paths. No CRAN upload publishes those artifacts.
* Start the next development version after the release records are saved.
