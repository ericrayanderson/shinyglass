from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Session-only notes. Titles are the keys so renaming a note saves a copy.
initial = {
    "Garden": "Move the basil to the sunny window.",
    "Books": "Pick up the library holds on Thursday.",
    "Sketches": "Draw the view from the footbridge.",
}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Write", ui.layout_columns(
        ui.card(ui.card_header("Notebook"),
                ui.input_text("search", "Find text", placeholder="Search all notes"),
                ui.input_select("note", "Matching notes", list(initial)),
                ui.input_action_button("open", "Open selected note"), ui.input_action_button("new_note", "New note")),
        ui.card(ui.card_header("Editor"),
                ui.input_text("title", "Title", "Garden", width="100%"),
                ui.input_text_area("body", "Note", initial["Garden"], width="100%", rows=6),
                ui.input_action_button("save", "Save note", class_="btn-primary"),
                ui.div(ui.output_text("message"), role="status")), col_widths=(4, 8)),
        ui.p("Save before opening another note. A new title creates a copy. Notes last for this session."),
        icon=symbol("m5 15 11-11q1-1 2 0l2 2q1 1 0 2L9 19l-6 2 2-6Zm9-9 4 4M5 15l4 4")),
    ui.nav_panel("All notes", ui.output_ui("notebook"),
        icon=symbol("M12 6Q8 3 2.5 5v14q5.5-2 9.5 1 4-3 9.5-1V5Q16 3 12 6Zm0 0v14")),
    title="Notes", id="view", fillable=False,
)


def server(input, output, session):
    notes = reactive.value(initial)
    status = reactive.value("3 notes")

    @reactive.effect
    def filter_notes():
        found = [k for k, v in notes().items() if input.search().casefold() in f"{k} {v}".casefold()]
        ui.update_select("note", choices=found)

    def edit(title, body):
        ui.update_text("title", value=title)
        ui.update_text_area("body", value=body)
        status.set("Opened " + title if title else "New note")

    @reactive.effect
    @reactive.event(input.open)
    def open_note():
        if input.note() in notes():
            edit(input.note(), notes()[input.note()])

    @reactive.effect
    @reactive.event(input.new_note)
    def new_note():
        edit("", "")

    @reactive.effect
    @reactive.event(input.save)
    def save():
        title = input.title().strip()
        if not title or not input.body().strip():
            status.set("Add a title and note.")
            return
        notes.set({**notes(), title: input.body()})
        status.set(f"Saved {title} ({len(notes())} notes)")

    @render.text
    def message():
        return status()

    @render.ui
    def notebook():
        return ui.layout_column_wrap(
            *(ui.card(ui.card_header(title), ui.p(body, style="white-space:pre-wrap;overflow-wrap:anywhere"))
              for title, body in notes().items()), width="17rem")


app = App(app_ui, server)
