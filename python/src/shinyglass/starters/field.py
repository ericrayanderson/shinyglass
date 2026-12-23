import csv
import re
from io import StringIO

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Temporary observation log. Coordinates are entered manually.
species = ["Swallow", "Heron", "Kestrel", "Finch"]
header = ("Site", "Species", "Count", "Latitude", "Longitude")


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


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
                ui.p("Export the log before closing the app. Use sample coordinates for sensitive sites."))),
        icon=symbol("M10 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm12 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2.5 14L6 5q.4-1 1.5-1H9q1 0 1 1v11m4 0V5q0-1 1-1h1.5q1.1 0 1.5 1l3.5 9M10 9h4m-4 4h4")),
    ui.nav_panel("Log", ui.card(ui.card_header("Recorded observations"),
                               ui.download_button("csv_file", "Save CSV"), ui.output_ui("records")),
        icon=symbol("M4 6h.2M9 6h11M4 12h.2M9 12h11M4 18h.2M9 18h11")),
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
