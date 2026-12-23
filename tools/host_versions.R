# Capture versions alongside browser reports. Presence alone isn't a test result.
matrix <- utils::read.csv("inst/compatibility.csv", colClasses = "character")
versions <- vapply(matrix$Host, function(p) {
  if (!nzchar(system.file(package = p))) return(NA_character_)
  as.character(utils::packageVersion(p))
}, character(1))
actual <- data.frame(Host = matrix$Host, Installed = unname(versions), R = as.character(getRversion()))
utils::write.csv(actual, row.names = FALSE, na = "not installed")
