from shiny import reactive, render, ui
from shinyglass import glass_app as App

colors = {"Ocean": "#1674df", "Leaf": "#229a75", "Berry": "#af3b68"}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Inputs", ui.layout_sidebar(
        ui.sidebar(ui.input_text("name", "Project", "Seaside"),
                   ui.input_selectize("color", "Swatch", list(colors)),
                   ui.input_radio_buttons("shape", "Style", ["Round", "Square"], inline=True),
                   ui.input_slider("size", "Size", 40, 150, 90, step=5),
                   ui.input_checkbox("label", "Show label", True),
                   ui.input_action_button("review", "Review", class_="btn-primary"),
                   ui.input_action_button("notify", "Test notification")),
        ui.layout_columns(ui.value_box("Swatch", ui.output_text("tone")),
                          ui.value_box("Diameter", ui.output_text("width")),
                          ui.value_box("Styles", "6")),
        ui.layout_columns(
            ui.card(ui.card_header("Preview"), ui.output_ui("sample"), full_screen=True),
            ui.card(ui.card_header("Delivery"),
                    ui.input_date_range("range", "Schedule"),
                    ui.input_checkbox_group("formats", "Formats", ["PDF", "SVG", "PNG"],
                                            selected=["SVG"], inline=True),
                    ui.input_numeric("copies", "Copies", 1, min=1, max=25),
                    ui.input_text_area("brief", "Production note", rows=2)))),
        icon=symbol("M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z")),
    ui.nav_panel("Panels", ui.layout_columns(
        ui.accordion(ui.accordion_panel("Project settings", ui.output_text("summary")),
                     ui.accordion_panel("Notes", ui.output_text("notes"))),
        ui.navset_card_underline(ui.nav_panel("Colors", ui.output_ui("palette")),
                                 ui.nav_panel("Sizes", ui.p("Use the slider for sizes from 40 to 150 pixels.")))),
        icon=symbol("m2 8 10-5 10 5-10 5L2 8Zm1 5 9 4.5 9-4.5M3 17l9 4.5 9-4.5")),
    ui.nav_panel("About", ui.card(ui.card_header("Keyboard"),
        ui.p("Use Tab to reach a control and the arrow keys to adjust it."),
        ui.p("The preview can expand to full screen. Escape returns to the form.")),
        icon=symbol("M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM11 11h1v6m-1.5 0H14M12 7.5h.1")),
    title="Control room", id="view", fillable=False,
)


def server(input, output, session):
    @render.text
    def tone():
        return input.color()

    @render.text
    def width():
        return f"{input.size()} px"

    @render.ui
    def sample():
        radius = "50%" if input.shape() == "Round" else "8%"
        size = input.size()
        style = f"width:{size}px;height:{size}px;background:{colors[input.color()]};border-radius:{radius};margin:auto"
        return ui.div(ui.div(style=style), ui.h3(input.name()) if input.label() else None,
                      style="padding:1rem;text-align:center")

    @reactive.calc
    def details():
        return f"{input.name()} {input.color()} {input.shape()} {input.size()} px"

    @render.text
    def summary():
        return details()

    @render.text
    def notes():
        return input.brief() or "No production notes."

    @render.ui
    def palette():
        return ui.tags.table(ui.tags.thead(ui.tags.tr(ui.tags.th("Name"), ui.tags.th("Hex"))),
            ui.tags.tbody(*(ui.tags.tr(ui.tags.th(k), ui.tags.td(v)) for k, v in colors.items())), class_="table")

    @reactive.effect
    @reactive.event(input.review)
    def review():
        ui.modal_show(ui.modal(ui.p(details()), ui.p(f"{input.copies()} copies " + ", ".join(input.formats())),
                               ui.p(" to ".join(map(str, input.range()))), ui.p(input.brief()),
                               title="Review project", easy_close=True))

    @reactive.effect
    @reactive.event(input.notify)
    def notify():
        ui.notification_show("Preview ready", type="message")


app = App(app_ui, server)
