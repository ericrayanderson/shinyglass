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


app_ui = ui.page_navbar(
    ui.nav_panel("Explore", ui.layout_sidebar(
        ui.sidebar(ui.input_checkbox_group("stations", "Stations", stations, selected=stations),
                   ui.input_slider("days", "Day range", 1, 14, (1, 14), step=1),
                   ui.input_select("sort", "Sort by", ["Rentals", "Minutes", "Day"]),
                   ui.input_checkbox("desc", "Highest first", True)),
        ui.layout_columns(ui.value_box("Records", ui.output_text("count")),
                          ui.value_box("Rentals", ui.output_text("total")),
                          ui.value_box("Mean ride", ui.output_text("duration"))),
        ui.card(ui.card_header("First eight matches"), ui.output_ui("preview")))),
    ui.nav_panel("Data", ui.card(ui.card_header("All matching rides"),
        ui.p("Each row is one station day. Minutes is the average length of a rental."),
        ui.download_button("csv_file", "Download selection"), ui.output_ui("all_rows"))),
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
