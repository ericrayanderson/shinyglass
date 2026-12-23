.sg_read_object <- function(text, file, limit) {
  if (is.null(text) == is.null(file)) stop("Supply either text or a file.")
  if (!is.null(file)) {
    if (!is.character(file) || length(file) != 1L || !file.exists(file) ||
        dir.exists(file) || file.size(file) > limit) {
      stop("Expected a local JSON file up to ", limit, " bytes.")
    }
    text <- rawToChar(readBin(file, "raw", limit + 1L))
    Encoding(text) <- "UTF-8"
  }
  if (!is.character(text) || length(text) != 1L || is.na(text) ||
      nchar(text, type = "bytes") > limit || !startsWith(trimws(text), "{")) {
    stop("Expected a JSON object up to ", limit, " bytes.")
  }
  data <- jsonlite::parse_json(text, simplifyVector = FALSE)
  if (anyDuplicated(names(data))) stop("Duplicate JSON field.")
  data
}
