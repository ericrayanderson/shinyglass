from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Fictional aggregate enrollment counts. No participant data.
sites = [
    ("Harbor", "Coast", 30, 30), ("Park", "Inland", 24, 40), ("Grove", "Inland", 15, 30),
    ("Hill", "Inland", 32, 40), ("Lake", "Coast", 25, 40),
]


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Enrollment",
        ui.layout_columns(
            ui.card(ui.card_header("Recruitment"),
                    ui.input_radio_buttons("area", "Region", ["All", "Coast", "Inland"], inline=True),
                    ui.input_checkbox("active", "Still enrolling"),
                    ui.h2(ui.output_text("count", inline=True)), ui.output_text("pending")),
            ui.card(ui.card_header("Progress by site"), ui.output_ui("progress")), col_widths=(4, 8)),
        ui.tags.small("Sample data for a fictional study"),
        icon=symbol("M4 20V12h3v8H4Zm6.5 0V4h3v16h-3Zm6.5 0V8h3v12h-3Z")),
    ui.nav_panel("Sites", ui.card(
        ui.card_header("All study sites"),
        ui.tags.table(ui.tags.thead(ui.tags.tr(*(ui.tags.th(v) for v in ("Site", "Region", "Enrolled", "Goal")))),
                      ui.tags.tbody(*(ui.tags.tr(*(ui.tags.td(str(v)) for v in row)) for row in sites)),
                      class_="table")),
        icon=symbol("M4 21h16M6 21V4q0-1 1-1h10q1 0 1 1v17M9.5 7h.5m4 0h.5m-5 3.5h.5m4 0h.5m-5 3.5h.5m4 0h.5M11 21v-3.5h2V21")),
    title="Study progress", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def current():
        return [(site, n, goal) for site, region, n, goal in sites
                if input.area() in ("All", region) and (not input.active() or n < goal)]

    @render.text
    def count():
        return f"{sum(n for _, n, _ in current())} of {sum(goal for _, _, goal in current())}"

    @render.text
    def pending():
        return f"{sum(goal-n for _, n, goal in current())} places open"

    @render.ui
    def progress():
        rows = []
        for site, n, goal in current():
            color = "#16a477" if n == goal else "#3385ed"
            rows.append(ui.div(
                ui.div(ui.tags.strong(site), ui.span(f"{n} of {goal}"),
                       style="display:flex;justify-content:space-between"),
                ui.div(ui.div(style=f"height:12px;border-radius:1rem;width:{n/goal:.0%};background:{color}"),
                       style="background:#89899433;border-radius:1rem;margin-top:.5rem"),
                style="padding:.7rem 0"))
        return ui.TagList(*rows)


app = App(app_ui, server)
