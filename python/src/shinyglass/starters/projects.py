from shiny import reactive, render, ui
from shinyglass import glass_app as App

lanes = ["Planned", "In progress", "Done"]
team = ["Ari", "Bo", "Cam"]
initial = {
    "Proofread labels": ("Ari", lanes[0]),
    "Confirm lighting": ("Cam", lanes[1]),
    "Print map": ("Bo", lanes[1]),
    "Choose artwork": ("Cam", lanes[2]),
}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Board", ui.h2(ui.output_text("progress", inline=True)), ui.output_ui("board"),
        ui.card(ui.card_header("Update a task"),
                ui.layout_columns(ui.input_select("task", "Task", list(initial)),
                                  ui.input_select("owner", "Assign to", team),
                                  ui.input_select("stage", "Move to", lanes)),
                ui.input_action_button("apply", "Update board", class_="btn-primary"),
                ui.div(ui.output_text("message"), role="status")),
        icon=symbol("m3 5 1.5 1.5L7.5 3m-4.5 9 1.5 1.5L7.5 10m-4.5 9 1.5 1.5L7.5 17M11 5h10m-10 7h10m-10 7h10")),
    ui.nav_panel("Add task", ui.card(ui.card_header("New task"), ui.input_text("title", "Task name"),
        ui.input_select("assignee", "Owner", team),
        ui.input_action_button("create", "Add to plan", class_="btn-primary"),
        ui.div(ui.output_text("created"), role="status")),
        icon=symbol("M12 5v14M5 12h14")),
    title="Exhibition", id="view", fillable=False,
)


def server(input, output, session):
    plan = reactive.value(initial)
    feedback = reactive.value("Changes last for this session.")
    notice = reactive.value("")

    @render.text
    def message():
        return feedback()

    @render.text
    def created():
        return notice()

    @render.text
    def progress():
        count = sum(stage == "Done" for _, stage in plan().values())
        return f"{count} of {len(plan())} complete"

    @render.ui
    def board():
        cards = []
        for lane in lanes:
            tasks = [ui.p(ui.tags.strong(task), ui.br(), owner)
                     for task, (owner, stage) in plan().items() if stage == lane]
            cards.append(ui.card(ui.card_header(f"{lane} {len(tasks)}"), *(tasks or [ui.p("No tasks")])))
        return ui.layout_columns(*cards)

    @reactive.effect
    @reactive.event(input.task)
    def choose():
        if input.task() in plan():
            owner, stage = plan()[input.task()]
            ui.update_select("owner", selected=owner)
            ui.update_select("stage", selected=stage)

    @reactive.effect
    @reactive.event(input.apply)
    def update():
        if input.task() in plan() and input.owner() in team and input.stage() in lanes:
            plan.set({**plan(), input.task(): (input.owner(), input.stage())})
            feedback.set(input.task() + " updated.")

    @reactive.effect
    @reactive.event(input.create)
    def create():
        title = input.title().strip()
        if not title or title in plan():
            notice.set("Choose a new task name.")
        elif input.assignee() in team:
            plan.set({**plan(), title: (input.assignee(), lanes[0])})
            ui.update_select("task", choices=list(plan()), selected=title)
            ui.update_text("title", value="")
            notice.set("Added " + title)


app = App(app_ui, server)
