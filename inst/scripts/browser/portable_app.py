from shiny import render, ui
from shinyglass import glass_app

page = ui.page_sidebar(
    ui.sidebar(
        ui.input_text("tree", "Tree", "Elm"),
        ui.input_action_button("save", "Record"),
    ),
    ui.output_text("status"),
    title="Orchard survey",
)


def server(input, output, session):
    @output
    @render.text
    def status():
        return f"{input.tree()} {input.save()}"


app = glass_app(page, server, strategy="static")
