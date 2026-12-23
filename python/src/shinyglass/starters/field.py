import csv
import re
from io import StringIO

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Temporary observation log. Coordinates are entered manually.
species = ["Swallow", "Heron", "Kestrel", "Finch"]
header = ("Site", "Species", "Count", "Latitude", "Longitude")

app_ui = ui.page_navbar(
    ui.nav_panel("Record", ui.layout_columns(
        ui.card(ui.card_header("Bird observation"),
                ui.input_text("site", "Site code", "Pier-1"),
                ui.input_select("species", "Species", species),
                ui.input_numeric("number", "Count", 1, min=1, max=9999, step=1),
                ui.input_numeric("lat", "Latitude", 45.52, min=-90, max=90, step=0.001),
                ui.input_numeric("lon", "Longitude", -122.68, min=-180, max=180, step=0.001),
                ui.input_action_button("add", "Log observation", class_="btn-primary")),
        ui.card(ui.card_header("This session"), ui.h2(ui.output_text("count", inline=True)),
                ui.div(ui.output_text("message"), role="status"), ui.output_ui("latest"),
                ui.p("Export the log before closing the app. Use sample coordinates for sensitive sites.")))),
    ui.nav_panel("Log", ui.card(ui.card_header("Recorded observations"),
                               ui.download_button("csv_file", "Save CSV"), ui.output_ui("records"))),
    title="Field log", id="view", fillable=False,
)


def server(input, output, session):
    entries = reactive.value([])
    note = reactive.value("Ready for your first observation.")

    @reactive.effect
    @reactive.event(input.add)
    def record():
        site, name, n = input.site().strip(), input.species(), input.number()
        lat, lon = input.lat(), input.lon()
        # Limit site codes to plain identifiers, even when opened in a spreadsheet.
        if not re.fullmatch("[A-Za-z0-9][A-Za-z0-9_-]{0,23}", site):
            note.set("Use a short site code starting with a letter or number.")
        elif n is None or not 1 <= n <= 9999 or n != round(n):
            note.set("Enter a whole count from 1 to 9999.")
        elif lat is None or lon is None or not -90 <= lat <= 90 or not -180 <= lon <= 180:
            note.set("Check both coordinates.")
        elif name in species:
            entries.set([*entries(), (site, name, int(n), lat, lon)])
            note.set("Observation saved.")

    @render.text
    def count():
        return f"{sum(x[2] for x in entries())} birds"

    @render.text
    def message():
        return note()

    @render.ui
    def latest():
        return ui.TagList(*(ui.p(ui.tags.strong(site), f" {name} x {n}")
                            for site, name, n, _, _ in reversed(entries()[-4:])))

    @render.ui
    def records():
        return ui.tags.table(
            ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in header))),
            ui.tags.tbody(*(ui.tags.tr(*(ui.tags.td(str(x)) for x in row)) for row in entries())),
            class_="table")

    @render.download(filename="observations.csv")
    def csv_file():
        buf = StringIO()
        writer = csv.writer(buf)
        writer.writerow(header)
        writer.writerows(entries())
        yield buf.getvalue()


app = App(app_ui, server)
