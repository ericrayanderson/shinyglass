from pathlib import Path
from shiny import App, render, ui
from route import station

app_ui = ui.page_navbar(
    ui.nav_panel("Run", ui.input_action_button("step", "Next stop"), ui.output_text("where")),
    ui.nav_panel("Plan", "Three stops"),
    title=Path("title.txt").read_text().strip(),
    header=ui.tags.link(rel="stylesheet", href="accent.css"),
)


def server(input, output, session):
    @render.text
    def where():
        return station(input.step())


app = App(app_ui, server, static_assets=Path(__file__).parent / "www")
