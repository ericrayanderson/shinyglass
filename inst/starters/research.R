library(shiny)
library(bslib)

# Offline source cards. Set RESEARCH_MODEL to a locally installed Ollama
# model and install ellmer to enable the optional synthesis control.
entries <- data.frame(
  Topic = c("Moon", "Mars", "Venus", "Jupiter"),
  Path = c("moon/facts", "mars/facts", "venus/venus-facts", "jupiter/jupiter-facts"),
  Summary = c(
    "The Moon orbits Earth in about 27 days. Its spin is synchronized with that orbit.",
    "Mars has two moons, Phobos and Deimos. Its thin atmosphere is mostly carbon dioxide.",
    "Venus is the hottest planet. Its thick atmosphere traps heat through a greenhouse effect.",
    "Jupiter is the largest planet. Its Great Red Spot is a long-lived storm."
  )
)
model <- Sys.getenv("RESEARCH_MODEL")
ready <- nzchar(model) && requireNamespace("ellmer", quietly = TRUE)

tokens <- function(x) {
  words <- strsplit(tolower(x), "[^a-z]+")[[1]]
  setdiff(words[nchar(words) > 2], c("the", "are", "how", "has", "its", "and", "does",
                                    "why", "for", "what", "with", "which", "that"))
}
source_card <- function(i) {
  div(style = "margin-bottom:1.25rem",
      strong(entries$Topic[i]), p(entries$Summary[i]),
      a(paste("NASA", entries$Topic[i], "facts"), target = "_blank", rel = "noopener noreferrer",
        href = paste0("https://science.nasa.gov/", entries$Path[i], "/")))
}

ui <- page_navbar(
  title = "Space desk", id = "view", fillable = FALSE,
  nav_panel("Ask", icon = icon("magnifying-glass"),
    layout_columns(col_widths = c(5, 7),
      card(card_header("Research question"),
           textAreaInput("query", "Search four source cards", "Why is Venus hot?", width = "100%"),
           if (ready) checkboxInput("use_ai", "Send question and matches to Ollama on the app server"),
           actionButton("ask", "Find evidence", class = "btn-primary"),
           tags$small(if (ready) "Check generated text against the sources." else "Offline keyword search")),
      card(card_header("Evidence"), div(role = "status", textOutput("answer")), uiOutput("results"))
    )
  ),
  nav_panel("Sources", icon = icon("book"),
    card(card_header("Solar system"), lapply(seq_len(nrow(entries)), source_card)))
)

server <- function(input, output, session) {
  answer <- reactiveVal("Search by planet or topic.")
  matches <- reactiveVal(integer())
  observeEvent(input$ask, {
    query <- substr(trimws(input$query), 1, 500)
    words <- tokens(query)
    scores <- vapply(entries$Summary, function(x) length(intersect(words, tokens(x))), integer(1))
    ranked <- order(scores, decreasing = TRUE)
    ids <- ranked[scores[ranked] > 0]
    matches(ids)
    if (!length(ids)) return(answer("No matches. Try Mars or atmosphere."))
    answer(if (length(ids) == 1) "Found one matching source card." else
      sprintf("Found %d matching source cards.", length(ids)))
    if (ready && isTRUE(input$use_ai)) {
      result <- tryCatch({
        chat <- ellmer::chat_ollama(
          model = model, base_url = "http://127.0.0.1:11434", echo = "none",
          system_prompt = "Use only the supplied facts. Answer briefly and name each source topic."
        )
        prompt <- paste(c(entries$Summary[ids], query), collapse = "\n")
        paste("Generated summary", chat$chat(prompt))
      }, error = function(e) "Ollama unavailable. The matching sources are below.")
      answer(result)
    }
  })
  output$answer <- renderText(answer())
  output$results <- renderUI(lapply(matches(), source_card))
}

shinyglass::glass_app(ui, server)
