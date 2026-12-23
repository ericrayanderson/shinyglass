import json
import os
import re
from http.client import HTTPConnection, HTTPException

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Offline source cards. Set RESEARCH_MODEL to a locally installed Ollama
# model to enable the optional synthesis control.
entries = [
    ("Moon", "moon/facts", "The Moon orbits Earth in about 27 days. Its spin is synchronized with that orbit."),
    ("Mars", "mars/facts", "Mars has two moons, Phobos and Deimos. Its thin atmosphere is mostly carbon dioxide."),
    ("Venus", "venus/venus-facts", "Venus is the hottest planet. Its thick atmosphere traps heat through a greenhouse effect."),
    ("Jupiter", "jupiter/jupiter-facts", "Jupiter is the largest planet. Its Great Red Spot is a long-lived storm."),
]
model = os.environ.get("RESEARCH_MODEL")


def tokens(x):
    stop = set("the are how has its and does why for what with which that".split())
    return set(re.findall("[a-z]{3,}", x.lower())) - stop


def source_card(item):
    name, path, summary = item
    return ui.div(ui.tags.strong(name), ui.p(summary),
                  ui.a(f"NASA {name} facts", href=f"https://science.nasa.gov/{path}/",
                       target="_blank", rel="noopener noreferrer"), style="margin-bottom:1.25rem")


def generate(query, items):
    prompt = "\n".join([item[2] for item in items] + [query])
    payload = {"model": model, "stream": False, "messages": [
        {"role": "system", "content": "Use only the supplied facts. Answer briefly and name each source topic."},
        {"role": "user", "content": prompt}]}
    conn = HTTPConnection("127.0.0.1", 11434, timeout=30)
    try:
        conn.request("POST", "/api/chat", json.dumps(payload), {"Content-Type": "application/json"})
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError("Model unavailable")
        return "Generated summary " + json.load(response)["message"]["content"]
    finally:
        conn.close()



def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Ask", ui.layout_columns(
        ui.card(ui.card_header("Research question"),
                ui.input_text_area("query", "Search four source cards", "Why is Venus hot?", width="100%"),
                ui.input_checkbox("use_ai", "Send question and matches to Ollama on the app server") if model else None,
                ui.input_action_button("ask", "Find evidence", class_="btn-primary"),
                ui.tags.small("Check generated text against the sources." if model else "Offline keyword search")),
        ui.card(ui.card_header("Evidence"), ui.div(ui.output_text("answer"), role="status"), ui.output_ui("results")),
        col_widths=(5, 7)),
        icon=symbol("M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6")),
    ui.nav_panel("Sources", ui.card(ui.card_header("Solar system"), *(source_card(x) for x in entries)),
        icon=symbol("M12 6Q8 3 2.5 5v14q5.5-2 9.5 1 4-3 9.5-1V5Q16 3 12 6Zm0 0v14")),
    title="Space desk", id="view", fillable=False,
)


def server(input, output, session):
    message = reactive.value("Search by planet or topic.")
    matches = reactive.value([])

    @reactive.effect
    @reactive.event(input.ask)
    def ask():
        query = input.query().strip()[:500]
        words = tokens(query)
        items = [x for x in entries if words & tokens(x[2])]
        items.sort(key=lambda x: len(words & tokens(x[2])), reverse=True)
        matches.set(items)
        if items:
            message.set("Found one matching source card." if len(items) == 1
                        else f"Found {len(items)} matching source cards.")
        else:
            message.set("No matches. Try Mars or atmosphere.")
        if model and input.use_ai() and items:
            try:
                message.set(generate(query, items))
            except (OSError, HTTPException, KeyError, TypeError, ValueError):
                message.set("Ollama unavailable. The matching sources are below.")

    @render.text
    def answer():
        return message()

    @render.ui
    def results():
        return ui.TagList(*(source_card(item) for item in matches()))


app = App(app_ui, server)
