"""Exercise the real Shiny session and wheel, without any optional CSS compiler."""
from shiny import reactive, render, ui
from shinyglass import glass_app, glass_profile, update_glass_theme

app_ui = ui.page_fluid(
    ui.h2("Station log"),
    ui.input_text("station", "Station", "North"),
    ui.input_action_button("night", "Night shift", class_="btn-primary"),
    ui.input_action_button("day", "Day shift"),
    ui.card(ui.output_text("summary")),
    lang="en",
)

def server(input, output, session):
    @render.text
    def summary():
        return f"{input.station()} logged {input.night()} night shifts"

    @reactive.effect
    @reactive.event(input.night)
    def _():
        update_glass_theme(
            session, preset="dark", intensity=0.85, primary="#B4EEAD",
            density="compact", performance="light", tokens={"radius":"28px"}
        )

    @reactive.effect
    @reactive.event(input.day)
    def _():
        update_glass_theme(session, preset="light", performance="auto")

app = glass_app(app_ui, server, config=glass_profile("forest"))
