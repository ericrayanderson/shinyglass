#' Tune a photo or generate a repeatable color mesh
#'
#' Pass this to the `wallpaper` argument of [glass_app()], [glass()] or
#' [glass_theme()]. Omit the image for a mesh. The mesh uses only CSS
#' gradients. Its seed affects placement without touching the R random
#' number generator. Photos load in the browser and may require a
#' matching content security policy. Check text contrast over custom images.
#'
#' @param image A site-relative path beginning with `./` or `/`, an HTTP
#'   or HTTPS URL, or an image data URI. Use `NULL` to generate a mesh.
#' @param blur Blur in CSS pixels from 0 to 80. Defaults to 48 for a photo
#'   and 0 for a mesh.
#' @param brightness Multiplier from 0.4 to 1.6. The defaults are 0.92 for
#'   photos and 1 for a mesh.
#' @param colors Three six-digit hex colors for a generated mesh.
#' @param seed Integer from 0 to 1,000,000 for repeatable placement.
#' @return A wallpaper setting for one page.
#' @examples
#' look <- glass_wallpaper(colors = c("#128AB4", "#B190EE", "#37A572"), seed = 17)
#' glass(shiny::fluidPage("Forecast"), wallpaper = look)
#' glass_wallpaper("./lake.png", blur = 20, brightness = 0.85)
#' @export
glass_wallpaper <- function(image = NULL, blur = NULL, brightness = NULL,
                            colors = NULL, seed = 42L) {
  image <- .glass_normalize_wallpaper(image)
  mesh <- is.null(image)
  if (is.null(blur)) blur <- if (mesh) 0 else 48
  if (is.null(brightness)) brightness <- if (mesh) 1 else 0.92
  check <- function(x, from, to) {
    is.numeric(x) && length(x) == 1L && is.finite(x) && x >= from && x <= to
  }
  if (!check(blur, 0, 80)) stop("Use a blur from 0 to 80.")
  if (!check(brightness, .4, 1.6)) stop("Use a brightness from 0.4 to 1.6.")
  if (!check(seed, 0, 1e6) || seed != floor(seed)) stop("Use an integer seed from 0 to 1000000.")
  number <- function(x) format(x, scientific = FALSE, decimal.mark = ".", trim = TRUE)
  tokens <- list(
    `--glass-wallpaper-blur` = paste0(number(blur), "px"),
    `--glass-wallpaper-brightness` = number(brightness)
  )
  if (!mesh && !is.null(colors)) stop("Choose a photo or a mesh.")
  if (mesh) {
    if (is.null(colors)) colors <- c("#007AFF", "#AF52DE", "#30B87A")
    if (!is.character(colors) || length(colors) != 3L || anyNA(colors) ||
        !all(grepl("^#[a-fA-F0-9]{6}$", colors))) stop("Use three six-digit hex colors.")
    state <- as.double(seed) + 1
    pos <- numeric(6L)
    for (i in seq_along(pos)) {
      state <- (state * 48271) %% 2147483647
      pos[i] <- state
    }
    pos <- c(0, 0, 70, 12, 25, 72) + pos %% c(30, 32, 31, 39, 51, 29)
    for (i in 1:3) {
      x <- pos[i * 2 - 1]
      y <- pos[i * 2]
      tokens[[paste0("--glass-mesh-color-", i)]] <- colors[[i]]
      tokens[[paste0("--glass-mesh-at-", i)]] <- sprintf("%d%% %d%%", x, y)
    }
  }
  structure(list(image = image, tokens = tokens), class = "shinyglass_wallpaper")
}
