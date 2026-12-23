test_that("existing 0.6.0 calls retain their names and positional arguments", {
  # Each line records a function and its formals in the CRAN 0.6.0 source.
  # Defaults can change in a major version. Existing arguments stay in order.
  signatures <- readLines(test_path("fixtures", "arguments-0.6.0.txt"))
  exports <- getNamespaceExports("shinyglass")
  for (sig in strsplit(signatures, " ", fixed = TRUE)) {
    name <- sig[[1L]]
    expect_true(name %in% exports, info = name)
    actual <- names(formals(getExportedValue("shinyglass", name)))
    expect_identical(as.character(utils::head(actual, length(sig) - 1L)), sig[-1L], info = name)
  }
})
