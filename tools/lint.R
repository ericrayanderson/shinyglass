# Correctness checks shared by development and CI. Stylistic migrations stay
# separate from changes to package behavior.
pkgload::load_all(quiet = TRUE)
linters <- list(
  duplicate_argument_linter = lintr::duplicate_argument_linter(),
  any_is_na_linter = lintr::any_is_na_linter(),
  equals_na_linter = lintr::equals_na_linter(),
  missing_argument_linter = lintr::missing_argument_linter(),
  assignment_linter = lintr::assignment_linter(),
  seq_linter = lintr::seq_linter(),
  object_usage_linter = lintr::object_usage_linter()
)
issues <- lintr::lint_package(linters = linters, relative_path = TRUE,
                              exclusions = list("tests", "inst", "vignettes"))
print(issues)
if (length(issues)) quit(status = 1)
