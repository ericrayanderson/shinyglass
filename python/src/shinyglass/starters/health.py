from shiny import render, ui
from shinyglass import glass_app as App

# Each row is a sample day with steps, minutes and floors climbed.
week = {
    "Mon": (6135, 18, 5), "Tue": (7230, 22, 6), "Wed": (10240, 42, 11),
    "Thu": (4880, 16, 4), "Fri": (8620, 32, 6), "Sat": (9250, 27, 7),
    "Sun": (6410, 22, 8),
}
colors = ("#ff3563", "#acf327", "#40ddff")
labels = ("Steps", "Minutes", "Floors")


def rings(amounts, goals):
    paths = []
    for i, (amount, goal) in enumerate(zip(amounts, goals)):
        arc = f'<circle cx="110" cy="110" r="{94 - i * 25}" stroke="{colors[i]}" pathLength="100"'
        paths.append(arc + ' opacity=".21"/>')
        paths.append(arc + f' stroke-dasharray="{min(100, amount / goal * 100):.2f} 100"/>')
    return ui.HTML('<svg viewBox="0 0 220 220" aria-hidden="true" style="width:min(100%,265px)">'
                   '<g fill="none" stroke-width="21" stroke-linecap="round" transform="rotate(-90 110 110)">'
                   + "".join(paths) + "</g></svg>")



def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Summary", ui.layout_columns(
        ui.card(ui.card_header("Daily activity"), ui.output_ui("progress"),
                ui.input_select("day", "Day", list(week), selected="Fri", width="100%")),
        ui.div(ui.card(ui.card_header("Steps this week"), ui.output_ui("bars")),
               ui.card(ui.card_header("Daily target"),
                       ui.input_slider("goal", "Steps", 3000, 15000, 10000, step=500, width="100%"),
                       ui.output_text("remaining"))), col_widths=(5, 7)),
        icon=symbol("M12 21C9 18 2 14 2.5 8A5 5 0 0 1 12 6.5 5 5 0 0 1 21.5 8C22 14 15 18 12 21Z")),
    ui.nav_panel("History", ui.card(
        ui.card_header("Example week"),
        ui.tags.table(ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in ("Day", *labels)))),
                      ui.tags.tbody(*(ui.tags.tr(*(ui.tags.td(str(x)) for x in (day, *values)))
                                      for day, values in week.items())), class_="table")),
        icon=symbol("M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 14h2m4 0h2m-8 3h2")),
    title="Activity", id="view", fillable=False,
)


def server(input, output, session):
    @render.ui
    def progress():
        amounts = week[input.day()]
        targets = (input.goal(), 30, 10)
        return ui.div(
            rings(amounts, targets),
            *(ui.div(labels[i], ui.tags.strong(f"{amounts[i]:,} / {targets[i]:,}", style=f"color:{colors[i]}"),
                     style="display:flex;justify-content:space-between;padding:.25rem .5rem")
              for i in range(3)),
            style="background:#121214;color:white;border-radius:1rem;padding:1rem;text-align:center",
        )

    @render.ui
    def bars():
        columns = []
        for day, (steps, _, _) in week.items():
            color = "#f53360" if day == input.day() else "#a2a2b660"
            bar = ui.div(style=f"border-radius:8px;height:{round(steps/54)}px;background:{color}")
            label = ui.tags.strong(day) if day == input.day() else day
            columns.append(ui.div(bar, label, style="flex:1", title=f"{steps} steps"))
        return ui.div(*columns, style="display:flex;align-items:flex-end;gap:.6rem;text-align:center")

    @render.text
    def remaining():
        left = input.goal() - week[input.day()][0]
        return f"{left} steps to go on {input.day()}" if left > 0 else f"Goal met on {input.day()}"


app = App(app_ui, server)
