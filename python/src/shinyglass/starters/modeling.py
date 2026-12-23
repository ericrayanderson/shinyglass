from statistics import fmean

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Fictional trip distances and travel times. Fit a line for each mode.
km = list(range(1, 11))
trips = {
    "Bike": [5, 9, 10, 15, 18, 24, 25, 29, 33, 37],
    "Bus": [12, 13, 16, 19, 25, 24, 27, 28, 35, 37],
}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Predict", ui.layout_columns(
        ui.card(ui.card_header("Travel time"),
                ui.input_radio_buttons("mode", "Transport", list(trips), inline=True),
                ui.input_numeric("distance", "Distance (km)", 5, min=1, max=10, step=0.5),
                ui.h2(ui.output_text("estimate", inline=True)), ui.output_text("score")),
        ui.card(ui.card_header("Linear fit"), ui.output_ui("plot"),
                ui.p("Dots are sample trips. The ring marks the prediction.")), col_widths=(4, 8)),
        icon=symbol("M3 4v16h18M7 15l4-5 4 2 6-7")),
    ui.nav_panel("Fit", ui.card(ui.card_header("Least squares"), ui.output_text("equation"),
                                ui.output_ui("observations")),
        icon=symbol("M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14h18M9 9v11")),
    title="Trip model", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def model():
        y = trips[input.mode()]
        xm, ym = fmean(km), fmean(y)
        covariance = sum((x - xm) * (t - ym) for x, t in zip(km, y))
        slope = covariance / sum((x - xm)**2 for x in km)
        return slope, ym - slope * xm

    def predict(x):
        slope, intercept = model()
        return intercept + slope * x

    @reactive.calc
    def valid():
        return input.distance() is not None and 1 <= input.distance() <= 10

    @render.text
    def estimate():
        return f"{predict(input.distance()):.1f} min" if valid() else "Choose 1 to 10 km."

    @render.text
    def score():
        y = trips[input.mode()]
        error = sum((t - predict(x))**2 for x, t in zip(km, y))
        spread = sum((t - fmean(y))**2 for t in y)
        return f"R squared {1 - error / spread:.3f}"

    @render.text
    def equation():
        slope, intercept = model()
        return f"Minutes = {intercept:.2f} + {slope:.2f} x km"

    @render.ui
    def observations():
        rows = (ui.tags.tr(ui.tags.th(str(x)), ui.tags.td(str(t)), ui.tags.td(f"{t - predict(x):.2f}"))
                for x, t in zip(km, trips[input.mode()]))
        return ui.tags.table(
            ui.tags.thead(ui.tags.tr(*(ui.tags.th(k) for k in ("km", "minutes", "residual")))),
            ui.tags.tbody(*rows), class_="table")

    @render.ui
    def plot():
        if not valid():
            return None

        # The SVG coordinates use the same fixed scales for both fits.
        def px(x):
            return 54 + (x - 1) * 49

        def py(y):
            return 284 - 6.5 * y

        dots = "".join(f'<circle cx="{px(x)}" cy="{py(t)}" r="5"/>' for x, t in zip(km, trips[input.mode()]))
        return ui.HTML(f"""
        <svg viewBox="0 0 540 330" role="img" aria-label="Trip duration and fitted line" style="width:100%">
          <g stroke="currentColor" opacity=".18"><path d="M54 24H495 M54 154H495 M54 284H495"/></g>
          <g fill="currentColor" font-size="18">
            <text x="12" y="30">40</text><text x="12" y="160">20</text><text x="12" y="290">0</text>
            <text x="48" y="319">1 km</text><text x="495" y="319" text-anchor="end">10 km</text>{dots}
          </g>
          <path stroke="#1584ec" stroke-width="4" d="M54 {py(predict(1))} L495 {py(predict(10))}"/>
          <circle fill="white" stroke="#1668c5" stroke-width="5"
                  cx="{px(input.distance())}" cy="{py(predict(input.distance()))}" r="10"/>
        </svg>""")


app = App(app_ui, server)
