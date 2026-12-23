from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Simulated bed counts only. No patient information is collected.
capacity = {"Cedar": 24, "Laurel": 18, "Pine": 12}
initial = {"Cedar": 20, "Laurel": 16, "Pine": 12}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Capacity",
        ui.layout_columns(
            ui.card(ui.card_header("Available beds"), ui.h2(ui.output_text("free", inline=True)),
                    ui.output_ui("wards")),
            ui.card(ui.card_header("Simulate flow"),
                    ui.input_select("unit", "Ward", list(capacity)),
                    ui.input_action_button("admit", "Admit one", class_="btn-primary"),
                    ui.input_action_button("leave", "Discharge one"),
                    ui.div(ui.output_text("message"), role="status"),
                    ui.input_action_link("reset", "Restore sample counts")),
            col_widths=(7, 5)),
        ui.p("Planning exercise with fictional counts. Changes last for this session."),
        icon=symbol("M4 21V5q0-2 2-2h12q2 0 2 2v16H4Zm5-12h6m-3-3v6M9 21v-5h6v5")),
    ui.nav_panel("Activity", ui.card(ui.card_header("Most recent first"), ui.output_ui("log")),
        icon=symbol("M4 6h.2M9 6h11M4 12h.2M9 12h11M4 18h.2M9 18h11")),
    title="Bed planning", id="view", fillable=False,
)


def server(input, output, session):
    occupied = reactive.value(initial)
    activity = reactive.value(["Started with 48 occupied beds"])
    status = reactive.value("Choose a ward to begin.")

    def adjust(delta):
        ward = input.unit()
        if ward not in capacity:
            return
        n = occupied()[ward] + delta
        if not 0 <= n <= capacity[ward]:
            status.set(ward + (" is full." if delta > 0 else " is empty."))
            return
        occupied.set({**occupied(), ward: n})
        event = "admission" if delta > 0 else "discharge"
        entry = f"{ward} {event}, {n} of {capacity[ward]} occupied"
        status.set(entry)
        activity.set([entry, *activity()])

    @reactive.effect
    @reactive.event(input.admit)
    def admit():
        adjust(1)

    @reactive.effect
    @reactive.event(input.leave)
    def discharge():
        adjust(-1)

    @reactive.effect
    @reactive.event(input.reset)
    def reset():
        occupied.set(initial)
        status.set("Restored sample counts.")
        activity.set(["Started with 48 occupied beds"])

    @render.text
    def message():
        return status()

    @render.text
    def free():
        total = sum(capacity.values())
        return f"{total - sum(occupied().values())} of {total} free"

    @render.ui
    def wards():
        return ui.TagList(*(ui.div(
            ui.div(ui.tags.strong(ward), ui.span(f" {cap - n} free")),
            ui.tags.meter(value=n, max=cap, high=cap - 1, optimum=0,
                          aria_label=ward + " occupied", style="width:100%;height:1.4rem"),
            ui.tags.small(f"{n} of {cap} occupied"), style="margin-bottom:1rem")
            for ward, n in occupied().items() for cap in [capacity[ward]]))

    @render.ui
    def log():
        return ui.tags.ol(*(ui.tags.li(entry) for entry in activity()))


app = App(app_ui, server)
