from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Quarterly revenue and operating cost in thousands of dollars.
sales = {"North": [354, 410, 459, 521], "South": [262, 288, 357, 370]}
cost = {"North": [290, 302, 326, 369], "South": [196, 215, 228, 250]}


def dollars(value):
    return "$" + format(value, ",") + "k"


app_ui = ui.page_navbar(
    ui.nav_panel("Overview",
        ui.input_radio_buttons("region", "Region", ["All", "North", "South"], inline=True),
        ui.layout_columns(ui.value_box("Annual revenue", ui.output_text("revenue")),
                          ui.value_box("Operating profit", ui.output_text("profit")),
                          ui.value_box("Operating margin", ui.output_text("margin"))),
        ui.card(ui.card_header("Quarterly performance"), ui.output_ui("columns"),
                ui.p("Illustrative revenue and operating cost in USD."))),
    ui.nav_panel("Ledger", ui.card(ui.card_header("Selected region"), ui.output_ui("ledger"))),
    title="Business review", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def totals():
        regions = sales if input.region() == "All" else [input.region()]
        return [(sum(sales[r][q] for r in regions), sum(cost[r][q] for r in regions)) for q in range(4)]

    @render.text
    def revenue():
        return dollars(sum(x for x, _ in totals()))

    @render.text
    def profit():
        return dollars(sum(x - y for x, y in totals()))

    @render.text
    def margin():
        return format(sum(x - y for x, y in totals()) / sum(x for x, _ in totals()), ".1%")

    @render.ui
    def columns():
        peak = max(x for x, _ in totals())
        return ui.div(*(
            ui.div(ui.tags.strong(dollars(x)),
                   ui.div(style=f"margin:.5rem auto;max-width:7rem;height:{round(180*x/peak)}px;"
                                "border-radius:10px;background:#2885ec"),
                   f"Q{i}", ui.div(ui.tags.small("Cost " + dollars(y))), style="text-align:center;flex:1")
            for i, (x, y) in enumerate(totals(), 1)
        ), style="display:flex;gap:4%;justify-content:space-evenly;align-items:flex-end")

    @render.ui
    def ledger():
        header = ui.tags.tr(*(ui.tags.th(x) for x in ("Quarter", "Revenue", "Cost", "Profit")))
        rows = [ui.tags.tr(ui.tags.th(f"Q{i}"), ui.tags.td(dollars(x)), ui.tags.td(dollars(y)),
                           ui.tags.td(dollars(x - y))) for i, (x, y) in enumerate(totals(), 1)]
        return ui.tags.table(ui.tags.thead(header), ui.tags.tbody(*rows), class_="table")


app = App(app_ui, server)
