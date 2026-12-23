from shiny import ui, render
from shinyglass import glass_app, glass_diagnostics

page = ui.page_fluid(
    ui.h1("Private sample"),
    ui.input_text("private_account", "Your name", "PRIVATE-VALUE"),
    ui.output_text("echo"),
    glass_diagnostics(),
    ui.tags.button(id="missing_name", type="button", style="width:32px;height:32px"),
    ui.tags.button(
        "Fixture",
        id="unreadable", type="button",
        style="color:#aaa!important;background:white!important;"
        "filter:none!important;backdrop-filter:none!important;text-shadow:none!important",
    ),
    title="Local diagnostics", lang="en",
)


def server(input, output, session):
    @output
    @render.text
    def echo():
        return input.private_account()


app = glass_app(page, server, primary="#006747", density="compact")
app.run(host="127.0.0.1", port=4196, launch_browser=False)
