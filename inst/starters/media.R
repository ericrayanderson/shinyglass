library(shiny)
library(bslib)

# Two original, four-second studies. Build a mono PCM WAV in memory.
scores <- list(
  "Daybreak" = c(60, 67, 64, 71, 69, 67, 64, 60),
  "Night sky" = c(57, 64, 69, 72, 76, 72, 67, 64)
)
recording <- function(notes) {
  rate <- 16000L
  time <- (0:(rate / 2 - 1)) / rate
  envelope <- (1 - exp(-time * 110)) * exp(-time * 6) * pmin(1, (0.5 - time) * 50)
  samples <- unlist(lapply(notes, function(key) {
    phase <- 2 * pi * 440 * 2^((key - 69) / 12) * time
    9000 * envelope * (sin(phase) + 0.24 * sin(2 * phase))
  }))
  bytes <- function(x, size = 4) writeBin(as.integer(x), raw(), size = size, endian = "little")
  data <- bytes(round(samples), 2)
  wav <- c(charToRaw("RIFF"), bytes(36 + length(data)), charToRaw("WAVEfmt "),
           bytes(16), bytes(c(1, 1), 2), bytes(c(rate, rate * 2)), bytes(c(2, 16), 2),
           charToRaw("data"), bytes(length(data)), data)
  paste0("data:audio/wav;base64,", gsub("\\s", "", jsonlite::base64_enc(wav)))
}
tracks <- lapply(scores, recording)

ui <- page_navbar(
  title = "Sound studies", id = "view", fillable = FALSE,
  nav_panel("Player", icon = icon("music"),
    layout_columns(col_widths = c(6, 6),
      uiOutput("art"),
      card(card_header("Now playing"), h2(textOutput("title", inline = TRUE)),
           uiOutput("audio"), radioButtons("track", "Track", names(tracks), inline = TRUE),
           actionButton("skip", "Next track"), tags$small("Original synthesized audio. Press play to listen."))
    )
  ),
  nav_panel("Scores", icon = icon("list"),
    card(card_header("MIDI notes"), p("Each note lasts half a second."),
         lapply(names(scores), function(name) p(strong(name), br(), paste(scores[[name]], collapse = " "))))
  )
)

server <- function(input, output, session) {
  output$title <- renderText(input$track)
  output$art <- renderUI({
    sky <- if (input$track == "Daybreak") "#ef8654" else "#182353"
    HTML(sprintf('<svg viewBox="0 0 460 380" aria-hidden="true" style="width:100%%;border-radius:1.5rem">
      <defs><linearGradient id="album" x2="0" y2="1">
        <stop stop-color="%s"/><stop offset="1" stop-color="#f9c4a2"/>
      </linearGradient></defs>
      <rect width="460" height="380" fill="url(#album)"/>
      <circle cx="295" cy="155" r="86" fill="#fff6da"/>
      <path d="M0 158 Q100 170 190 235 T460 200 V380H0" fill="#714880"/>
      <path d="M0 268 Q125 335 260 265 T460 231 V380H0" fill="#412e5b"/>
      <path d="M0 303 Q170 271 255 326 T460 295 V380H0" fill="#1b1839"/>
      </svg>', sky))
  })
  output$audio <- renderUI({
    req(input$track %in% names(tracks))
    tags$audio(src = tracks[[input$track]], controls = NA, preload = "metadata",
               "aria-label" = input$track, style = "width:100%;max-width:100%")
  })
  observeEvent(input$skip, {
    i <- match(input$track, names(tracks)) %% length(tracks) + 1
    updateRadioButtons(session, "track", selected = names(tracks)[i])
  })
}

shinyglass::glass_app(ui, server)
