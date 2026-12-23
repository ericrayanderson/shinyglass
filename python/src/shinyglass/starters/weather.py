from shiny import render, ui
from shinyglass import glass_app as App

# Local sample forecasts keep this app usable without a weather service.
forecast = {
    "Bergen": (11, "#12558a", "Broken cloud", 19),
    "Lisbon": (23, "#803951", "Sunny", 12),
    "Kyoto": (18, "#305951", "Hazy", 7),
}
mountains = ui.HTML("""
<svg viewBox="0 0 540 210" preserveAspectRatio="none" aria-hidden="true"
     style="position:absolute;bottom:0;left:0;width:100%;height:70%">
  <path fill="#6b8d9e" d="M0 110L120 135 246 87 340 110 480 62 540 94V210H0Z"/>
  <path fill="#3c637f" d="M0 120L92 158 230 140 299 150 425 99 540 123V210H0Z"/>
  <path fill="#193e55" d="M0 151L112 184 206 159 300 189 406 137 540 160V210H0Z"/>
  <path fill="#0d2d48" d="M0 187L140 172 220 198 320 174 406 196 540 142V210H0Z"/>
</svg>""")


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Today", ui.layout_columns(
        ui.output_ui("sky"),
        ui.card(ui.card_header("Location"),
                ui.input_radio_buttons("city", "City", list(forecast), inline=True),
                ui.input_radio_buttons("unit", "Temperature", ["Celsius", "Fahrenheit"], inline=True),
                ui.output_text("wind"), ui.tags.small("Illustrative observations")), col_widths=(7, 5)),
        ui.card(ui.card_header("Hourly outlook"), ui.output_ui("hours")),
        icon=symbol("M6 20a4 4 0 1 1-.2-8A6 6 0 0 1 17 13a3.5 3.5 0 1 1 1 7ZM12 8a4 4 0 1 1 6.6 4M16 2v1M9 4l1 1m12-1-1 1m1 4h1")),
    ui.nav_panel("Week", ui.card(ui.card_header(ui.output_text("title")), ui.output_ui("week")),
        icon=symbol("M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 14h2m4 0h2m-8 3h2")),
    title="Forecast", id="view", fillable=False,
)


def server(input, output, session):
    def temperature(x):
        return f"{round(32 + 1.8 * x)}°F" if input.unit() == "Fahrenheit" else f"{round(x)}°C"

    @render.ui
    def sky():
        now, color, outlook, _ = forecast[input.city()]
        return ui.div(
            mountains,
            ui.div(ui.tags.strong(input.city(), style="font-size:1.5rem"),
                   ui.div(temperature(now), style="font-size:4rem;font-weight:350;line-height:1.2"),
                   ui.tags.strong(outlook), style="position:relative;text-shadow:0 1px 5px #16243288"),
            style="position:relative;overflow:hidden;border-radius:1.5rem;min-height:19rem;height:100%;"
                  f"padding:1.55rem;color:white;background:radial-gradient(circle 2.5rem at 80% 55%,#fff0c6 98%,transparent),linear-gradient({color},#9cbbcb)",
        )

    @render.text
    def wind():
        return f"Wind {forecast[input.city()][3]} km/h"

    @render.ui
    def hours():
        now = forecast[input.city()][0]
        return ui.div(*(
            ui.div(ui.tags.small(label),
                   ui.div(ui.tags.strong(temperature(now + delta), style="font-size:1.15rem")), style="padding:.35rem")
            for label, delta in zip(("Now", "11am", "1pm", "3pm", "5pm"), (0, 1, 3, 2, -1))
        ), style="display:flex;justify-content:space-around;text-align:center;flex-wrap:wrap")

    @render.text
    def title():
        return input.city() + " this week"

    @render.ui
    def week():
        now = forecast[input.city()][0]
        days = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
        rows = [ui.tags.tr(ui.tags.td(day), ui.tags.td(temperature(now + delta - 8)),
                           ui.tags.td(temperature(now + delta)))
                for day, delta in zip(days, (3, 4, 2, 1, 3, 6, 4))]
        return ui.tags.table(ui.tags.thead(ui.tags.tr(ui.tags.th("Day"), ui.tags.th("Low"), ui.tags.th("High"))),
                             ui.tags.tbody(*rows), class_="table")


app = App(app_ui, server)
