import csv
from io import StringIO

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Two weeks of sample bike rentals from three stations.
stations = ["Campus", "Harbor", "Square"]
columns = ("Day", "Station", "Rentals", "Minutes")
rides = [(i % 14 + 1, stations[i // 14], 18 + (i + 1) * 17 % 53, 8 + (i + 1) * 11 % 20)
         for i in range(42)]


def table(rows):
    return ui.tags.table(
        ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in columns))),
        ui.tags.tbody(*(ui.tags.tr(*(ui.tags.td(str(x)) for x in row)) for row in rows)),
        class_="table")



def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Explore", ui.layout_sidebar(
        ui.sidebar(ui.input_checkbox_group("stations", "Stations", stations, selected=stations),
                   ui.input_slider("days", "Day range", 1, 14, (1, 14), step=1),
                   ui.input_select("sort", "Sort by", ["Rentals", "Minutes", "Day"]),
                   ui.input_checkbox("desc", "Highest first", True)),
        ui.layout_columns(ui.value_box("Records", ui.output_text("count")),
                          ui.value_box("Rentals", ui.output_text("total")),
                          ui.value_box("Mean ride", ui.output_text("duration"))),
        ui.card(ui.card_header("First eight matches"), ui.output_ui("preview"))),
        icon=symbol("M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5.5 16l4-8H16l-5 8H5.5Zm5.5 0L8 5H6m1 0h3m8.5 11L15 4h3")),
    ui.nav_panel("Data", ui.card(ui.card_header("All matching rides"),
        ui.p("Each row is one station day. Minutes is the average length of a rental."),
        ui.download_button("csv_file", "Download selection"), ui.output_ui("all_rows")),
        icon=symbol("M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14h18M9 9v11")),
    title="Bike share", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def filtered():
        start, end = input.days()
        rows = [row for row in rides if row[1] in input.stations() and start <= row[0] <= end]
        return sorted(rows, key=lambda row: row[columns.index(input.sort())], reverse=input.desc())

    @render.text
    def count():
        return str(len(filtered()))

    @render.text
    def total():
        return str(sum(row[2] for row in filtered()))

    @render.text
    def duration():
        if not filtered():
            return "N/A"
        minutes = sum(row[2] * row[3] for row in filtered())
        return f"{minutes / sum(row[2] for row in filtered()):.1f} min"

    @render.ui
    def preview():
        return table(filtered()[:8]) if filtered() else ui.p("Choose at least one station.")

    @render.ui
    def all_rows():
        return table(filtered())

    @render.download(filename="rides.csv")
    def csv_file():
        buf = StringIO()
        writer = csv.writer(buf)
        writer.writerow(columns)
        writer.writerows(filtered())
        yield buf.getvalue()


app = App(app_ui, server)
