import csv
from io import StringIO

from shiny import reactive, render, ui
from shinyglass import glass_app as App

orders = [
    ("Notebook", "Online", 84, 15), ("Pen", "Online", 126, 8), ("Planner", "Online", 62, 24),
    ("Notebook", "Store", 34, 15), ("Pen", "Store", 113, 8), ("Planner", "Store", 48, 24),
]
header = ("Item", "Channel", "Units", "Price", "Net")


def money(x):
    return "$" + format(x, ",.2f")


app_ui = ui.page_navbar(
    ui.nav_panel("Analysis", ui.layout_sidebar(
        ui.sidebar(ui.input_radio_buttons("channel", "Channel", ["All", "Online", "Store"], inline=True),
                   ui.input_slider("discount", "Scenario discount", 0, 40, 0, step=5, post="%"),
                   ui.input_action_button("clear", "Clear scenario")),
        ui.layout_columns(ui.value_box("Net revenue", ui.output_text("net")),
                          ui.value_box("Units", ui.output_text("units")),
                          ui.value_box("Discount", ui.output_text("savings"))),
        ui.card(ui.card_header("Revenue by product"), ui.output_ui("products")))),
    ui.nav_panel("Orders", ui.card(ui.card_header("Selected orders"), ui.output_ui("selected"),
                                   ui.download_button("csv_file", "Export CSV"))),
    title="Sales", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def selection():
        return [(name, channel, units, price, round(units * price * (1 - input.discount()/100), 2))
                for name, channel, units, price in orders if input.channel() in ("All", channel)]

    @render.text
    def net():
        return money(sum(x[4] for x in selection()))

    @render.text
    def units():
        return str(sum(x[2] for x in selection()))

    @render.text
    def savings():
        return money(sum(n * price - net for _, _, n, price, net in selection()))

    @render.ui
    def selected():
        return ui.tags.table(
            ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in header))),
            ui.tags.tbody(*(ui.tags.tr(*(ui.tags.td(str(x)) for x in row)) for row in selection())),
            class_="table")

    @render.ui
    def products():
        totals = {}
        for item, _, _, _, amount in selection():
            totals[item] = totals.get(item, 0) + amount
        return ui.TagList(*(ui.div(
            ui.div(ui.tags.strong(name), ui.span(money(totals[name])), style="display:flex;justify-content:space-between"),
            ui.div(style="background:#1980ed;height:12px;border-radius:10px;margin-top:6px;"
                         f"width:{totals[name]/max(totals.values()):.0%}"), style="margin:.85rem 0")
            for name in sorted(totals, key=totals.get, reverse=True)))

    @reactive.effect
    @reactive.event(input.clear)
    def reset():
        ui.update_radio_buttons("channel", selected="All")
        ui.update_slider("discount", value=0)

    @render.download(filename="orders.csv")
    def csv_file():
        buf = StringIO()
        writer = csv.writer(buf)
        writer.writerow(header)
        writer.writerows(selection())
        yield buf.getvalue()


app = App(app_ui, server)
