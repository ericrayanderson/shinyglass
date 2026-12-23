"""An installable, server-backed Shiny app with fictional routes."""
from pathlib import Path

from shiny import render, ui
from shinyglass import (
    glass_app, glass_metric, glass_metric_group, glass_mobile, glass_sparkline,
    glass_icon, glass_segmented_control,
)

walks = {
    "Harbor walk": (3, [3, 5, 8, 14, 8, 16, 12, 6, 3]),
    "Quarry loop": (6, [8, 31, 29, 68, 52, 88, 79, 41, 8]),
    "Pine ridge": (8, [52, 105, 139, 121, 156, 225, 180, 96, 52]),
}
app_ui = ui.page_navbar(
    ui.nav_panel("Routes",
        ui.div(
            ui.tags.img(class_="coast", src="coast.svg", alt="", width=800, height=360),
            ui.card(
                glass_segmented_control("route", "Choose a walk",
                                        dict(zip(walks, ["Harbor", "Quarry", "Ridge"]))),
                ui.output_ui("summary"),
            ),
            ui.card(ui.card_header("Elevation profile"), ui.output_ui("profile")),
            class_="hikes",
        ),
        icon=glass_icon("map")),
    ui.nav_panel("Plan",
        ui.div(
            ui.card(ui.card_header(ui.output_text("title")),
                    ui.input_slider("pace", "Minutes per kilometer", 10, 30, 15, step=1, width="100%"),
                    ui.input_numeric("breaks", "Rest time in minutes", 10, min=0, max=240),
                    ui.output_ui("duration"),
                    ui.tags.small("Walking time plus stops. This example uses fictional trails.")),
            class_="hikes",
        ),
        icon=glass_icon("clock")),
    title="Day hikes", id="view", fillable=False, lang="en",
    header=ui.TagList(
        glass_mobile(installable=True),
        ui.head_content(ui.tags.link(rel="stylesheet", href="hikes.css")),
    ),
)


def server(input, output, session):
    @render.ui
    def summary():
        km, heights = walks[input.route()]
        rise = sum(max(b - a, 0) for a, b in zip(heights, heights[1:]))
        return glass_metric_group(
            glass_metric("Distance", km, "km"),
            glass_metric("Ascent", rise, "m"),
        )

    @render.ui
    def profile():
        _, h = walks[input.route()]
        return ui.TagList(
            glass_sparkline(h, label="Sample elevations in meters", area=True),
            ui.tags.small(f"{input.route()} rises from {min(h)} to {max(h)} m"),
        )

    @render.text
    def title():
        return f"{input.route()} itinerary"

    @render.ui
    def duration():
        km, _ = walks[input.route()]
        stops = input.breaks()
        if stops is None or not 0 <= stops <= 240:
            return "Choose a rest time from 0 to 240 minutes."
        return glass_metric("Total time", km * input.pace() + stops, "min")


app = glass_app(app_ui, server, static_assets=Path(__file__).parent / "www")
