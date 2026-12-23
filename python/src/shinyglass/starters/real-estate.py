from math import expm1, log1p

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Sample listings and a fixed-rate, 30-year loan.
listings = {
    "Market loft": (1, 830, 285000),
    "Orchard cottage": (2, 1310, 432000),
    "Bay townhouse": (3, 1820, 585000),
}


def money(x):
    return "$" + format(x, ",.0f")



def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Browse", ui.layout_columns(
        ui.card(ui.card_header("Search"),
                ui.input_slider("budget", "Maximum price", 250000, 700000, 500000,
                                step=5000, pre="$", width="100%"),
                ui.input_select("home", "Listing", list(listings)[:2]),
                ui.input_slider("deposit", "Down payment", 0, 100, 20, post="%"),
                ui.input_numeric("rate", "Annual interest (%)", 6, min=0, max=30, step=0.25)),
        ui.card(ui.card_header(ui.output_text("matches")), ui.output_ui("details"),
                ui.input_action_button("save", "Toggle favorite"),
                ui.div(ui.output_text("saved"), role="status")), col_widths=(5, 7)),
        ui.tags.small("Illustrative principal and interest over 30 years. Excludes tax, insurance and fees."),
        icon=symbol("m2 11 9-8q1-1 2 0l9 8M5 9v10q0 2 2 2h3v-7h4v7h3q2 0 2-2V9")),
    ui.nav_panel("Favorites", ui.card(ui.card_header("Saved listings"), ui.output_ui("favorites")),
        icon=symbol("M12 21C9 18 2 14 2.5 8A5 5 0 0 1 12 6.5 5 5 0 0 1 21.5 8C22 14 15 18 12 21Z")),
    title="House hunt", id="view", fillable=False,
)


def server(input, output, session):
    shortlist = reactive.value([])

    @reactive.calc
    def available():
        return [name for name, (_, _, price) in listings.items() if price <= input.budget()]

    @reactive.effect
    @reactive.event(input.budget)
    def choices():
        homes = available()
        selected = input.home() if input.home() in homes else homes[:1]
        ui.update_select("home", choices=homes, selected=selected)

    @render.text
    def matches():
        return f"{len(available())} within budget"

    @render.ui
    def details():
        if not available():
            return ui.p("Increase your budget to see listings.")
        if input.home() not in available():
            return None
        beds, area, price = listings[input.home()]
        if input.rate() is None or not 0 <= input.rate() <= 30:
            return ui.p("Enter a rate from 0 to 30%.")
        rate = input.rate() / 1200
        loan = price * (1 - input.deposit() / 100)
        payment = loan / 360 if not rate else loan * rate / -expm1(-360 * log1p(rate))
        return ui.TagList(ui.h2(input.home()), ui.h3(money(price)), ui.p(f"{beds} bed, {area} sq ft"),
                          ui.hr(), ui.p("Estimated monthly payment"), ui.h2(money(payment)))

    @reactive.effect
    @reactive.event(input.save)
    def toggle():
        name, saved = input.home(), shortlist()
        if name in available():
            shortlist.set([x for x in saved if x != name] if name in saved else [*saved, name])

    @render.text
    def saved():
        return f"{len(shortlist())} saved"

    @render.ui
    def favorites():
        if not shortlist():
            return ui.p("No favorites yet.")
        return ui.TagList(*(ui.p(ui.tags.strong(name), " ", money(listings[name][2])) for name in shortlist()))


app = App(app_ui, server)
