#' Derive an accent and check text contrast
#'
#' Use a brand hex color or the path to a local PNG logo. Logo extraction
#' groups similar colors and favors frequent saturated pixels over neutral
#' backgrounds. Inspect the result before using a brand color. The text
#' variant is adjusted towards black or white for the requested background.
#' Ratios apply to the exact solid color pair, not to arbitrary images.
#'
#' @param source Six-digit hex color or a PNG file name.
#' @param background Six-digit hex paper color.
#' @param ratio Minimum contrast ratio between text and background.
#' @return A named list with the original accent, on-accent ink, text color,
#'   background, measured ratio and an ordered series of tints.
#' @examples
#' glass_brand("#007AFF")
#' @export
glass_brand <- function(source, background = "#FFFFFF", ratio = 4.5) {
  if (!is.character(source) || length(source) != 1L || is.na(source)) stop("Expected a color or PNG path.")
  if (!grepl("^#[[:xdigit:]]{6}$", source)) source <- .sg_logo_color(source)
  if (length(background) != 1L || !grepl("^#[[:xdigit:]]{6}$", background)) stop("Use a hex background.")
  if (length(ratio) != 1 || !is.numeric(ratio) || !is.finite(ratio) || ratio < 1 || ratio > 21) {
    stop("Use a ratio between 1 and 21.")
  }
  luminance <- function(hex) {
    rgb <- grDevices::col2rgb(hex) / 255
    rgb <- ifelse(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055)^2.4)
    as.vector(c(.2126, .7152, .0722) %*% rgb)
  }
  contrast <- function(a, b) {
    x <- luminance(a)
    y <- luminance(b)
    (pmax(x, y) + .05) / (pmin(x, y) + .05)
  }
  ink <- function(fill) {
    candidates <- c("#000000", "#FFFFFF")
    candidates[which.max(contrast(fill, candidates))]
  }
  # Match the integer interpolation in Python, including half-step rounding.
  interpolate <- function(a, b, steps) {
    rgb <- grDevices::col2rgb(c(a, b))
    channel <- function(i) {
      floor((rgb[i, 1] * (steps:0) + rgb[i, 2] * (0:steps)) / steps + 0.5)
    }
    grDevices::rgb(channel(1), channel(2), channel(3), maxColorValue = 255)
  }
  ramp <- interpolate(source, ink(background), 255)
  scores <- contrast(ramp, background)
  i <- which(scores >= ratio)[1]
  if (is.na(i)) stop("The requested contrast is impossible on this background.")
  list(primary = toupper(source), on_primary = ink(source), text = ramp[i],
       background = background, ratio = scores[i],
       tints = interpolate(background, ramp[i], 5))
}

.sg_logo_color <- function(file) {
  if (!file.exists(file)) stop("Expected a six-digit color or local PNG file.")
  if (!requireNamespace("png", quietly = TRUE)) stop("Install png to extract a logo color.")
  # Bound the decoded dimensions before allocating a raster.
  header <- readBin(file, "raw", 24)
  if (length(header) != 24L || !identical(as.integer(header[1:8]), c(137L,80L,78L,71L,13L,10L,26L,10L))) {
    stop("Use a PNG image.")
  }
  size <- readBin(header[17:24], integer(), 2, endian = "big")
  if (anyNA(size) || any(size <= 0) || prod(size) > 8e6) stop("Use a logo up to eight megapixels.")
  img <- png::readPNG(file)
  channels <- if (length(dim(img)) == 2) 1 else dim(img)[3]
  dim(img) <- c(prod(size), channels)
  visible <- if (channels %in% c(2, 4)) which(img[, channels] > .5) else seq_len(nrow(img))
  if (!length(visible)) stop("No visible logo pixels.")
  keep <- visible[seq(1L, length(visible), by = ceiling(length(visible) / 50000))]
  rgb <- img[keep, if (channels < 3) c(1, 1, 1) else 1:3, drop = FALSE]
  bins <- as.vector(floor(rgb * 15) %*% c(256, 16, 1))
  weights <- .025 + (do.call(pmax, as.data.frame(rgb)) - do.call(pmin, as.data.frame(rgb)))^2
  score <- rowsum(matrix(weights), bins)
  best <- as.numeric(rownames(score)[which.max(score)])
  color <- colMeans(rgb[bins == best, , drop = FALSE])
  grDevices::rgb(color[1], color[2], color[3])
}

#' Exchange design tokens as JSON
#'
#' Export ordinary CSS values or a flat Tokens Studio object for Figma.
#' Import accepts either representation. The optional file must be local.
#' Only a single CSS value is allowed per token. Imported values may not
#' contain URLs or executable markup.
#'
#' @param tokens Named list of CSS values.
#' @param file Optional output file for export, or input file for import.
#' @param format Plain CSS property names or Tokens Studio names.
#' @param text JSON string, as an alternative to a file.
#' @return JSON text for export, a named list for use with [glass_add_tokens()]
#'   for import.
#' @examples
#' text <- glass_export_tokens(list(blur = "24px", primary = "#006747"))
#' glass_import_tokens(text)
#' @export
glass_export_tokens <- function(tokens = glass_token_pack(), file = NULL,
                                format = c("css", "figma")) {
  format <- match.arg(format)
  tokens <- .glass_normalize_token_list(tokens)
  if (format == "figma") {
    tokens <- lapply(tokens, function(value) {
      type <- if (grepl("^(#|rgba?\\(|hsla?\\()", value)) "color" else
        if (grepl("^[0-9.]+(px|rem|em)$", value)) "dimension" else "other"
      list(value = value, type = type)
    })
  }
  text <- if (!length(tokens)) "{}" else
    as.character(jsonlite::toJSON(tokens, auto_unbox = TRUE, pretty = TRUE))
  if (!is.null(file)) writeLines(text, file, useBytes = TRUE)
  text
}

#' @rdname glass_export_tokens
#' @export
glass_import_tokens <- function(text = NULL, file = NULL) {
  values <- .sg_read_object(text, file, 1000000L)
  if (!length(values)) return(list())
  if (!all(grepl("^--[A-Za-z_][A-Za-z0-9_-]*$", names(values)))) stop("Invalid CSS variable name.")
  out <- lapply(values, function(x) {
    if (is.list(x)) {
      if (anyDuplicated(names(x))) stop("Duplicate JSON field.")
      x <- x[["value"]]
    }
    if (!is.character(x) || length(x) != 1L || is.na(x) || !nzchar(trimws(x)) ||
        !grepl("^[a-zA-Z0-9 ,./%#()*+_-]+$", x) ||
        grepl("(url|image|image-set|expression)[[:space:]]*\\(|/[*]", x, ignore.case = TRUE)) {
      stop("Expected one plain CSS value per property.")
    }
    x
  })
  .glass_normalize_token_list(out)
}
