from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Illustrative holdings in USD. Each scenario changes one position.
funds = {"Equities": 32000, "Bonds": 12000, "Cash": 6000}
colors = ("#2479ed", "#af58d3", "#16a47c")


def money(x):
    return f"${x:,.0f}"



def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Allocation", ui.layout_columns(
        ui.card(ui.card_header("Illustrative balance"),
                ui.h1(ui.output_text("total", inline=True)), ui.output_text("change"), ui.output_ui("mix")),
        ui.card(ui.card_header("Price scenario"),
                ui.input_radio_buttons("asset", "Holding", list(funds), inline=True),
                ui.input_slider("move", "Change in price", -40, 40, 0, post="%", width="100%"),
                ui.input_action_button("reset", "Reset change")),
        col_widths=(7, 5)),
        icon=symbol("M10 3.5a9 9 0 1 0 10.5 10.5H10ZM14 2.5V10h7.5A9 9 0 0 0 14 2.5Z")),
    ui.nav_panel("Positions", ui.card(
        ui.card_header("Holdings in USD"), ui.output_ui("positions"),
        ui.p("The example assumes no fees, taxes or rebalancing.")),
        icon=symbol("M4 6h.2M9 6h11M4 12h.2M9 12h11M4 18h.2M9 18h11")),
    title="Portfolio", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def scenario():
        result = funds.copy()
        result[input.asset()] *= 1 + input.move() / 100
        return result

    @reactive.effect
    @reactive.event(input.reset)
    def reset():
        ui.update_slider("move", value=0)

    @render.text
    def total():
        return money(sum(scenario().values()))

    @render.text
    def change():
        initial = sum(funds.values())
        return f"{sum(scenario().values()) / initial - 1:+.1%} from {money(initial)}"

    @render.ui
    def mix():
        total = sum(scenario().values())
        bars, labels = [], []
        for (name, value), color in zip(scenario().items(), colors):
            share = value / total
            bars.append(ui.div(style=f"height:22px;flex:{round(1000*share)};background:{color}"))
            labels.append(ui.div(
                ui.span(name, style=f"padding-left:.7rem;border-left:5px solid {color}"),
                ui.tags.strong(f"{share:.1%}"), style="display:flex;justify-content:space-between;padding:.6rem 0"))
        return ui.TagList(ui.div(*bars, style="display:flex;gap:2px;border-radius:2rem;overflow:hidden;margin:1rem 0"),
                          *labels)

    @render.ui
    def positions():
        return ui.tags.table(
            ui.tags.thead(ui.tags.tr(ui.tags.th("Holding"), ui.tags.th("Initial"), ui.tags.th("Scenario"))),
            ui.tags.tbody(*(ui.tags.tr(ui.tags.td(name), ui.tags.td(money(funds[name])), ui.tags.td(money(x)))
                            for name, x in scenario().items())), class_="table")


app = App(app_ui, server)
