## Submission

This updates shinyglass 0.6.0 to 1.0.0. Existing Shiny apps can adopt the
theme by changing the launch call. New helpers preview an app locally,
inspect migration edits, adapt navigation to smaller screens and support
appearance preferences. The existing R functions retain their argument
order. NEWS and the migration vignette describe changes to visual defaults
and minimum dependency versions.

## Test environments

* Debian 13, R 4.6.2 and 4.5.0, source build with the PDF manual
* GitHub Actions on Ubuntu (R release, devel and oldrel), macOS and
  Windows (R 4.5)

## R CMD check --as-cran

0 errors, 0 warnings and 1 NOTE on R 4.6.2.

* The incoming check reports seven updates in the preceding six months.
  The last CRAN version was published on 2 November 2026. This submission
  groups the new interface, compatibility changes and documentation into
  one major update.

On R 4.5.0, the same archive had one additional NOTE because R could not
reach its external clock services. The timestamp check passed on R 4.6.2.
An independent UTC check also found no future timestamps.

## Reverse dependencies

No reverse dependencies were listed on CRAN for 0.6.0.
