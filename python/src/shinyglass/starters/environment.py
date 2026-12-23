from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Illustrative daily river measurements in centimeters above the gauge datum.
readings = {
    "Grove": [32, 30, 34, 44, 62, 68, 87, 110, 101, 87, 78, 67, 61, 53],
    "Valley": [56, 54, 55, 57, 63, 68, 72, 79, 98, 112, 105, 87, 75, 67],
    "Meadow": [22, 27, 26, 27, 29, 36, 41, 45, 46, 51, 61, 60, 53, 39],
}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Trends", ui.layout_columns(
        ui.card(ui.card_header("Water level"), ui.h2(ui.output_text("today", inline=True)),
                ui.output_ui("trend"), ui.output_text("over")),
        ui.card(ui.card_header("Monitoring"),
                ui.input_radio_buttons("station", "Station", list(readings)),
                ui.input_slider("level", "Reference level", 20, 120, 80, step=5, post=" cm"),
                ui.p("Simulated data from 1 to 14 April. The dashed line marks your reference.")),
        col_widths=(8, 4)),
        icon=symbol("M2 6q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 18q2.5-3 5 0t5 0 5 0 5 0")),
    ui.nav_panel("Readings", ui.card(ui.card_header(ui.output_text("title")), ui.output_ui("daily")),
        icon=symbol("M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14h18M9 9v11")),
    title="River watch", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def levels():
        return readings[input.station()]

    @render.text
    def today():
        return f"{input.station()} {levels()[-1]} cm"

    @render.text
    def title():
        return input.station() + " daily levels"

    @render.ui
    def daily():
        rows = (ui.tags.tr(ui.tags.th(f"2026-04-{i:02}"), ui.tags.td(str(cm)))
                for i, cm in enumerate(levels(), 1))
        return ui.tags.table(ui.tags.thead(ui.tags.tr(ui.tags.th("Date"), ui.tags.th("Centimeters"))),
                             ui.tags.tbody(*rows), class_="table")

    @render.text
    def over():
        days = sum(x > input.level() for x in levels())
        return f"{days} days above {input.level()} cm"

    @render.ui
    def trend():
        points = " ".join(f"{10 + 40*i},{250 - 2*x}" for i, x in enumerate(levels()))
        ref = 250 - 2 * input.level()
        peak = max(levels())
        label = f"River level peaked at {peak} cm on April {levels().index(peak) + 1}"
        return ui.HTML(f"""
        <svg viewBox="0 0 540 285" role="img" aria-label="{label}" style="width:100%">
          <defs><linearGradient id="water" x2="0" y2="1">
          <stop stop-color="#1689ef" stop-opacity=".5"/><stop offset="1" stop-color="#1689ef" stop-opacity=".05"/>
          </linearGradient></defs>
          <polygon points="10,250 {points} 530,250" fill="url(#water)"/>
          <polyline points="{points}" fill="none" stroke="#1689ef" stroke-width="5" stroke-linejoin="round"/>
          <path d="M10 {ref} h520" fill="none" stroke="currentColor" stroke-dasharray="6 7" stroke-width="2"/>
          <g fill="currentColor" font-size="19"><text x="10" y="277">Apr 1</text>
          <text x="530" y="277" text-anchor="end">Apr 14</text></g></svg>""")


app = App(app_ui, server)
