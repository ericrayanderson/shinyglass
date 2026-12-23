from shiny import reactive, render, ui
from shinyglass import glass_app as App

tickets = {
    "SR-1024": ("Replace worn headsets", "Support", 480),
    "SR-1025": ("Book a training room", "Learning", 350),
    "SR-1026": ("Renew analytics license", "Finance", 920),
}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Review", ui.h2(ui.output_text("waiting", inline=True)),
        ui.layout_columns(
            ui.card(ui.card_header("Purchase request"),
                    ui.input_select("ticket", "Reference", list(tickets)),
                    ui.output_ui("request")),
            ui.card(ui.card_header("Decision"),
                    ui.input_radio_buttons("decision", "Recommendation", ["Approve", "Return"], inline=True),
                    ui.input_text_area("comment", "Note to requester", width="100%"),
                    ui.input_action_button("submit", "Record decision", class_="btn-primary"),
                    ui.div(ui.output_text("status"), role="status"))),
        ui.p("Training queue. No messages are sent and no purchases are made."),
        icon=symbol("M2.5 14 6 5h12l3.5 9v4q0 2-2 2h-15q-2 0-2-2ZM3 14h5l2 2h4l2-2h5")),
    ui.nav_panel("History", ui.card(ui.card_header("Session decisions"), ui.output_ui("events")),
        icon=symbol("M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2")),
    title="Service desk", id="view", fillable=False,
)


def server(input, output, session):
    journal = reactive.value({})
    message = reactive.value("Add a note to return a request.")

    @render.text
    def waiting():
        return f"{len(tickets) - len(journal())} awaiting review"

    @render.ui
    def request():
        name, team, amount = tickets[input.ticket()]
        return ui.TagList(ui.h3(name), ui.p(team), ui.h4("$" + str(amount)),
                          ui.tags.strong("Reviewed" if input.ticket() in journal() else "Pending"))

    @reactive.effect
    @reactive.event(input.ticket)
    def change():
        ui.update_text_area("comment", value="")
        message.set("Add a note to return a request.")

    @reactive.effect
    @reactive.event(input.submit)
    def submit():
        ref, action, note = input.ticket(), input.decision(), input.comment().strip()
        if ref not in tickets or action not in ("Approve", "Return"):
            return
        if ref in journal():
            message.set("Already reviewed.")
        elif action == "Return" and not note:
            message.set("Please add a note.")
        else:
            journal.set({**journal(), ref: f"{ref} {action} {note}"})
            message.set(f"{ref} recorded.")

    @render.text
    def status():
        return message()

    @render.ui
    def events():
        if not journal():
            return ui.p("No decisions yet.")
        return ui.tags.ol(*(ui.tags.li(entry) for entry in journal().values()))


app = App(app_ui, server)
