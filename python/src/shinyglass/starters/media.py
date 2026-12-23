import base64
import io
import math
import struct
import wave

from shiny import reactive, render, ui
from shinyglass import glass_app as App

# Two original, four-second studies. Build a mono PCM WAV in memory.
scores = {
    "Daybreak": [60, 67, 64, 71, 69, 67, 64, 60],
    "Night sky": [57, 64, 69, 72, 76, 72, 67, 64],
}


def recording(notes):
    rate = 16000
    samples = []
    for key in notes:
        freq = 440 * 2 ** ((key - 69) / 12)
        for i in range(rate // 2):
            time = i / rate
            envelope = (1 - math.exp(-time * 110)) * math.exp(-time * 6) * min(1, (0.5 - time) * 50)
            phase = 2 * math.pi * freq * time
            samples.append(round(9000 * envelope * (math.sin(phase) + 0.24 * math.sin(2 * phase))))
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "NONE"))
        wav.writeframes(struct.pack(f"<{len(samples)}h", *samples))
    return "data:audio/wav;base64," + base64.b64encode(buf.getvalue()).decode()


tracks = {name: recording(notes) for name, notes in scores.items()}


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Player", ui.layout_columns(
        ui.output_ui("art"), ui.card(ui.card_header("Now playing"),
            ui.h2(ui.output_text("title", inline=True)), ui.output_ui("audio"),
            ui.input_radio_buttons("track", "Track", list(tracks), inline=True),
            ui.input_action_button("skip", "Next track"),
            ui.tags.small("Original synthesized audio. Press play to listen.")), col_widths=(6, 6)),
        icon=symbol("M9 17.5a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0Zm11-2a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0ZM9 17.5V6l11-3v12.5M9 10l11-3")),
    ui.nav_panel("Scores", ui.card(ui.card_header("MIDI notes"), ui.p("Each note lasts half a second."),
        *(ui.p(ui.tags.strong(name), ui.br(), " ".join(map(str, score))) for name, score in scores.items())),
        icon=symbol("M4 6h.2M9 6h11M4 12h.2M9 12h11M4 18h.2M9 18h11")),
    title="Sound studies", id="view", fillable=False,
)


def server(input, output, session):
    @render.text
    def title():
        return input.track()

    @render.ui
    def art():
        sky = "#ef8654" if input.track() == "Daybreak" else "#182353"
        return ui.HTML(f"""
        <svg viewBox="0 0 460 380" aria-hidden="true" style="width:100%;border-radius:1.5rem">
          <defs><linearGradient id="album" x2="0" y2="1">
            <stop stop-color="{sky}"/><stop offset="1" stop-color="#f9c4a2"/>
          </linearGradient></defs>
          <rect width="460" height="380" fill="url(#album)"/>
          <circle cx="295" cy="155" r="86" fill="#fff6da"/>
          <path d="M0 158 Q100 170 190 235 T460 200 V380H0" fill="#714880"/>
          <path d="M0 268 Q125 335 260 265 T460 231 V380H0" fill="#412e5b"/>
          <path d="M0 303 Q170 271 255 326 T460 295 V380H0" fill="#1b1839"/>
        </svg>""")

    @render.ui
    def audio():
        return ui.tags.audio(src=tracks[input.track()], controls=True, preload="metadata",
                             aria_label=input.track(), style="width:100%;max-width:100%")

    @reactive.effect
    @reactive.event(input.skip)
    def skip():
        i = (list(tracks).index(input.track()) + 1) % len(tracks)
        ui.update_radio_buttons("track", selected=list(tracks)[i])


app = App(app_ui, server)
