import calendar
from datetime import date

from shiny import reactive, render, ui
from shinyglass import glass_app as App

times = [f"{h:02}:00" for h in range(7, 21)]

app_ui = ui.page_navbar(
    ui.nav_panel("Month", ui.layout_columns(
        ui.card(ui.card_header(ui.output_text("month")), ui.output_ui("grid"),
                ui.tags.small("The circle marks the selected date. Bold dates have events.")),
        ui.card(ui.card_header("Selected day"),
                ui.input_date("date", "Date", value=date.today(), weekstart=1),
                ui.output_ui("today"), ui.input_text("event", "New event"),
                ui.input_select("time", "Time", times, selected="10:00"),
                ui.input_action_button("add", "Add event", class_="btn-primary"),
                ui.div(ui.output_text("feedback"), role="status")), col_widths=(7, 5))),
    ui.nav_panel("Agenda", ui.card(ui.card_header("All events"), ui.output_ui("agenda"))),
    title="Day planner", id="view", fillable=False,
)


def server(input, output, session):
    events = reactive.value([(date.today(), "09:00", "Planning meeting")])
    notice = reactive.value("Events last for this session.")

    @render.text
    def month():
        return input.date().strftime("%B %Y") if input.date() else ""

    @render.ui
    def grid():
        day = input.date()
        if not day:
            return None

        def cell(d):
            if d.month != day.month:
                return ui.tags.td()
            n = sum(item[0] == d for item in events())
            style = "display:inline-grid;place-items:center;width:1.9em;height:1.9em;"
            if day == d:
                style += "background:#0860c8;color:white;border-radius:50%"
            return ui.tags.td(ui.span(
                ui.tags.strong(str(d.day)) if n else str(d.day),
                ui.span(f"{n} events", class_="visually-hidden") if n else None,
                style=style, aria_current="date" if day == d else None))

        weeks = calendar.Calendar().monthdatescalendar(day.year, day.month)
        return ui.tags.table(
            ui.tags.thead(ui.tags.tr(*(ui.tags.th(d) for d in ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]))),
            ui.tags.tbody(*(ui.tags.tr(*(cell(d) for d in week)) for week in weeks)),
            style="width:100%;text-align:center;line-height:2.5")

    @reactive.effect
    @reactive.event(input.add)
    def add():
        name = input.event().strip()
        if not name or not input.date():
            notice.set("Enter an event name and date.")
            return
        events.set(sorted([*events(), (input.date(), input.time(), name)]))
        ui.update_text("event", value="")
        notice.set("Added " + name)

    @render.text
    def feedback():
        return notice()

    @render.ui
    def today():
        items = [ui.p(ui.tags.strong(t), " ", name) for d, t, name in events() if d == input.date()]
        return ui.TagList(*items) if items else ui.p("No events.")

    @render.ui
    def agenda():
        return ui.TagList(*(ui.p(ui.tags.strong(d.isoformat()), f" {t} {name}") for d, t, name in events()))


app = App(app_ui, server)
