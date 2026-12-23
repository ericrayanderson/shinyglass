from shiny import reactive, render, ui
from shinyglass import glass_app as App

# The harbor, paths and distances are illustrative. No map service is needed.
stops = {
    "Pier": (95, 250, 0.0, "Start at the ferry gate."),
    "Market": (237, 227, 1.1, "Turn inland at the market."),
    "Garden": (365, 142, 2.2, "Take the path across the garden."),
    "Lookout": (492, 85, 3.6, "Finish at the upper viewpoint."),
}


def route_map(stop):
    pins = "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="white" stroke="#185ec7" stroke-width="4"/>'
                   for x, y, _, _ in stops.values())
    x, y, _, _ = stops[stop]
    return ui.HTML(f"""
    <svg viewBox="0 0 580 354" role="img" aria-label="Harbor walk at {stop}" style="width:100%;border-radius:1.3rem">
    <rect width="580" height="354" fill="#edeae3"/>
    <path fill="#a3dfb0" d="M270 0H580V112L518 165L365 219L320 135L246 108Z"/>
    <path fill="#b2e3bd" d="M0 25H88V123H0ZM174 181H252V245H174Z"/>
    <path fill="none" stroke="white" stroke-width="9"
      d="M134 0V285M0 153H277L484 235M267 0V230L205 354M0 87H255M0 225H164V0M289 265L497 0M3 193L340 288"/>
    <path fill="#98d3f0" d="M0 280Q210 243 309 301T580 168V354H0Z"/>
    <path fill="none" stroke="#fff" stroke-width="13" d="M95 250L134 250V227H237L267 162L365 142L403 94L492 85"/>
    <path fill="none" stroke="#1672d7" stroke-width="7" d="M95 250L134 250V227H237L267 162L365 142L403 94L492 85"/>
    {pins}<circle cx="{x}" cy="{y}" r="14" fill="#0075f5" stroke="white" stroke-width="5"/>
    <g font-size="19" font-weight="600" fill="#203a53"><text x="58" y="220">Pier</text>
    <text x="177" y="265">Market</text><text x="325" y="179">Garden</text>
    <text x="428" y="54">Lookout</text></g></svg>""")


app_ui = ui.page_navbar(
    ui.nav_panel("Route", ui.layout_columns(
        ui.output_ui("map"),
        ui.card(ui.card_header("Harbor walk"),
                ui.input_select("stop", "Stop", list(stops), width="100%"),
                ui.h3(ui.output_text("distance", inline=True)), ui.output_text("note"),
                ui.input_action_button("next_stop", "Next stop", class_="btn-primary"),
                ui.tags.small("Illustrative map")), col_widths=(8, 4))),
    ui.nav_panel("Itinerary", ui.card(
        ui.card_header("Walking directions"),
        ui.tags.table(ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in ("Stop", "km", "Note")))),
                      ui.tags.tbody(*(ui.tags.tr(ui.tags.td(stop), ui.tags.td(str(km)), ui.tags.td(note))
                                      for stop, (_, _, km, note) in stops.items())), class_="table"))),
    title="Trail guide", id="view", fillable=False,
)


def server(input, output, session):
    @render.ui
    def map():
        return route_map(input.stop())

    @render.text
    def distance():
        return f"{3.6 - stops[input.stop()][2]:.1f} km to go"

    @render.text
    def note():
        return stops[input.stop()][3]

    @reactive.effect
    @reactive.event(input.next_stop)
    def advance():
        names = list(stops)
        ui.update_select("stop", selected=names[(names.index(input.stop()) + 1) % len(names)])


app = App(app_ui, server)
