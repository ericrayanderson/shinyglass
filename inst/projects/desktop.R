library(shiny)
library(bslib)
library(shinyglass)

# Sample places. Favorites last for this session. Only the toolbar layout persists.
places <- read.csv("www/places.csv", stringsAsFactors = FALSE)
ui <- page_sidebar(
  sidebar = sidebar(
    title = "Field guide", width = "17rem", open = "desktop",
    glass_shortcut(glass_search_field("find", "Search", placeholder = "Find a place"), "Mod+/"),
    glass_segmented_control("collection", "Collection", c("All", "Saved")),
    radioButtons("place", "Places", places$title),
    textOutput("count")
  ),
  tags$head(tags$link(rel = "stylesheet", href = "guide.css")),
  div(class = "guide", id = "guide",
    div(class = "guide-actions",
      glass_toolbar(
        actionButton("prev_page", "Previous", icon = glass_icon("back")),
        glass_shortcut(
          actionButton("next_page", "Next", icon = glass_icon("back")),
          "Mod+Shift+Enter"
        ),
        glass_shortcut(actionButton("save", "Save", icon = glass_icon("heart")), "Mod+Enter"),
        label = "Places", id = "tools", customize = TRUE, persist = TRUE,
        keys = c("Previous", "Next", "Save")
      ),
      glass_command_palette(
        actionButton("menu_prev", "Previous place"),
        actionButton("menu_next", "Next place"),
        actionButton("menu_save", "Save or remove this place"),
        shortcut = TRUE
      )
    ),
    uiOutput("reader")
  ),
  fillable = FALSE, lang = "en", window_title = "Field guide"
)

server <- function(input, output, session) {
  saved <- reactiveVal(character())
  choices <- reactive({
    all <- places$title
    if (identical(input$collection, "Saved")) all <- intersect(all, saved())
    all[grepl(tolower(trimws(input$find)), tolower(all), fixed = TRUE)]
  })
  current <- reactive({
    options <- choices()
    if (isTRUE(input$place %in% options)) input$place else options[1]
  })
  observeEvent(choices(), {
    updateRadioButtons(session, "place", choices = choices(),
                       selected = if (length(choices())) current() else character())
  })
  move <- function(step) {
    names <- choices()
    i <- match(current(), names)
    if (length(names)) {
      updateRadioButtons(session, "place", selected = names[(i - 1 + step) %% length(names) + 1])
    }
  }
  observeEvent(input$prev_page + input$menu_prev, move(-1), ignoreInit = TRUE)
  observeEvent(input$next_page + input$menu_next, move(1), ignoreInit = TRUE)
  observeEvent(input$save + input$menu_save, {
    key <- req(current())
    saved(if (key %in% saved()) setdiff(saved(), key) else c(saved(), key))
  }, ignoreInit = TRUE)
  observe({
    label <- if (current() %in% saved()) "Remove" else "Save"
    updateActionButton(session, "save", label = label)
  })
  output$count <- renderText(sprintf("%d of %d saved", length(saved()), nrow(places)))
  output$reader <- renderUI({
    if (!length(choices())) {
      return(glass_empty_state("No matching places", "Try All or clear the search."))
    }
    p <- places[places$title == current(), ]
    tags$article(
      tags$img(class = "guide-view", src = p$scene, alt = p$alt, width = 800, height = 360),
      div(class = "guide-body",
        div(tags$small(p$habitat), h1(p$title), tags$p(p$description)),
        glass_inspector(
          tags$strong(p$season), tags$p(p$tip),
          title = "What to look for"
        )
      )
    )
  })
}

glass_app(ui, server, density = "compact")
