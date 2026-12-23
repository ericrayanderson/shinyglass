"""Browse sample places with a customizable toolbar."""
import csv
from pathlib import Path

from shiny import reactive, render, ui
from shinyglass import (
    glass_app, glass_command_palette, glass_empty_state, glass_icon,
    glass_inspector, glass_search_field, glass_segmented_control,
    glass_shortcut, glass_toolbar,
)

assets = Path(__file__).parent / "www"
with (assets / "places.csv").open(encoding="utf-8") as stream:
    places = {row["title"]: row for row in csv.DictReader(stream)}

app_ui = ui.page_sidebar(
    ui.sidebar(
        glass_shortcut(glass_search_field("find", "Search", placeholder="Find a place"), "Mod+/"),
        glass_segmented_control("collection", "Collection", ["All", "Saved"]),
        ui.input_radio_buttons("place", "Places", list(places)),
        ui.output_text("count"),
        title="Field guide", width="17rem", open="desktop",
    ),
    ui.head_content(ui.tags.link(rel="stylesheet", href="guide.css")),
    ui.div(
        ui.div(
            glass_toolbar(
                ui.input_action_button("prev_page", "Previous", icon=glass_icon("back")),
                glass_shortcut(
                    ui.input_action_button("next_page", "Next", icon=glass_icon("back")),
                    "Mod+Shift+Enter",
                ),
                glass_shortcut(ui.input_action_button("save", "Save", icon=glass_icon("heart")),
                               "Mod+Enter"),
                label="Places", id="tools", customize=True, persist=True,
                keys=["Previous", "Next", "Save"],
            ),
            glass_command_palette(
                ui.input_action_button("menu_prev", "Previous place"),
                ui.input_action_button("menu_next", "Next place"),
                ui.input_action_button("menu_save", "Save or remove this place"),
                shortcut=True,
            ),
            class_="guide-actions",
        ),
        ui.output_ui("reader"), class_="guide", id="guide",
    ),
    fillable=False, lang="en", window_title="Field guide",
)


def server(input, output, session):
    # Session-local favorites. Only the toolbar layout persists.
    saved = reactive.value(frozenset())

    @reactive.calc
    def choices():
        q = input.find().strip().lower()
        return [k for k in places if q in k.lower()
                and (input.collection() != "Saved" or k in saved())]

    @reactive.calc
    def current():
        options = choices()
        if not options:
            return None
        return input.place() if input.place() in options else options[0]

    @reactive.effect
    @reactive.event(choices)
    def filter_places():
        ui.update_radio_buttons("place", choices=choices(), selected=current() or "")

    def move(step):
        options = choices()
        if options:
            i = options.index(current())
            ui.update_radio_buttons("place", selected=options[(i + step) % len(options)])

    @reactive.effect
    @reactive.event(input.prev_page, input.menu_prev)
    def previous_place():
        move(-1)

    @reactive.effect
    @reactive.event(input.next_page, input.menu_next)
    def next_place():
        move(1)

    @reactive.effect
    @reactive.event(input.save, input.menu_save)
    def toggle_saved():
        if current():
            saved.set(saved() ^ {current()})

    @reactive.effect
    def save_label():
        ui.update_action_button("save", label="Remove" if current() in saved() else "Save")

    @render.text
    def count():
        return f"{len(saved())} of {len(places)} saved"

    @render.ui
    def reader():
        if not current():
            return glass_empty_state(title="No matching places", message="Try All or clear the search.")
        p = places[current()]
        return ui.tags.article(
            ui.tags.img(class_="guide-view", src=p["scene"], alt=p["alt"], width=800, height=360),
            ui.div(
                ui.div(ui.tags.small(p["habitat"]), ui.h1(p["title"]), ui.p(p["description"])),
                glass_inspector(ui.tags.strong(p["season"]), ui.p(p["tip"]), title="What to look for"),
                class_="guide-body",
            ),
        )


app = glass_app(app_ui, server, density="compact", static_assets=assets)
