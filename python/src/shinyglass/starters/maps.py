from shiny import reactive, render, ui
from shinyglass import glass_app as App

# This walk is fictional. All the artwork lives in the app file.
stops = {
    "Pier": (100, 380, 0.0, "Start at the ferry gate."),
    "Market": (207, 244, 1.1, "Turn inland at the market."),
    "Garden": (369, 142, 2.2, "Take the path across the garden."),
    "Lookout": (468, 81, 3.6, "Finish at the upper viewpoint."),
}


def route_map(stop):
    pins = "".join(f'<circle cx="{x}" cy="{y}" r="8" fill="white" stroke="#175bc0" stroke-width="4"/>'
                   for x, y, _, _ in stops.values())
    x, y, _, _ = stops[stop]
    return ui.HTML(f"""
    <svg viewBox="0 0 560 476" class="harbor-walk" role="img" aria-label="Harbor walk at {stop}"
         style="width:100%;border-radius:1.3rem">
    <style>
      .harbor-walk{{--land:#f4f1ed;--block:#e8e4df;--road:#fff;--major:#e0dad2;--water:#96d6f6;--inlet:#8acdf1;--park:#c5ebb1;--grove:#a0d896;--path:#effadf;--text:#273643;--name:#23537a;--route:#006cf0}}
      @media(prefers-color-scheme:dark){{
        .harbor-walk{{--land:#373942;--block:#40414a;--road:#555761;--major:#262831;--water:#143c61;--inlet:#113557;--park:#234737;--grove:#285843;--path:#507960;--text:#fafbff;--name:#a7dcff;--route:#3295ff}}
      }}
    </style>
    <defs>
      <pattern id="town" width="76" height="54" patternUnits="userSpaceOnUse" patternTransform="translate(17 4) rotate(-16)">
        <rect width="76" height="54" fill="var(--road)"/>
        <rect x="2.5" y="2.5" width="71" height="49" rx="4" fill="var(--land)"/>
        <path fill="var(--block)" d="M9 10h15v34H9zM27 10h39v14H27zM27 27h19v17H27zM49 27h17v17H49z"/>
      </pattern>
      <path id="avenues" d="M-7 123L344 22M-6 292L298 205M121 -9L208 293M-14 374L200 313Q240 302 267 276T354 208M30 385L-10 246M140 353L70 112M275 289L185 -13"/>
      <path id="trail" d="M100 380L87 337L152 318L136 264L207 244L196 207L263 188C304 177 291 127 336 134L369 142C419 155 409 84 468 81"/>
    </defs>
    <rect width="560" height="476" fill="url(#town)"/>
    <path fill="var(--park)" d="M16 123l68 -20 13 45 -68 20zM42 285l65 -19 13 44 -65 19zM129 1l40 138 58 -16L192 0z"/>
    <g fill="none">
      <use href="#avenues" stroke="var(--major)" stroke-width="13"/>
      <use href="#avenues" stroke="var(--road)" stroke-width="10"/>
    </g>
    <path fill="var(--park)" d="M249 0H560V335L429 295Q363 244 316 242Q277 230 270 187L258 145L279 103Z"/>
    <path fill="var(--grove)" d="M260 0H413Q393 54 338 53C301 51 318 90 285 88ZM379 79C383 32 470 63 466 0H560V86C529 66 518 113 477 103C435 94 437 136 410 118Q378 103 379 79ZM285 186Q300 133 325 158T390 171Q416 166 425 193Q416 211 363 205T285 186Z"/>
    <g fill="none" stroke="var(--path)" stroke-width="4">
      <path d="M314 0Q281 83 349 110T440 190L495 223M264 147Q289 153 312 103T382 49Q418 43 443 0M318 250Q358 177 369 142T407 83Q422 62 560 46M473 81L520 149Q546 157 560 128"/>
      <use href="#trail"/>
    </g>
    <path fill="var(--water)" d="M458 139C511 157 463 222 436 175C426 158 435 133 458 139Z"/>
    <path fill="var(--water)" d="M0 402L79 380L74 361L187 329L193 350L304 319Q352 305 373 265Q391 202 451 216T540 158L560 146V476H0Z"/>
    <path fill="var(--inlet)" d="M191 476L270 425Q338 407 388 330C423 275 446 320 493 274L560 205V476Z"/>
    <path fill="none" stroke="var(--land)" stroke-width="9" d="M44 379L58 430L77 425M93 348L113 420M167 326L186 390M193 323L208 372L301 346M320 296L338 348L372 326"/>
    <path fill="none" stroke="var(--land)" stroke-width="4" d="M228 364l6 19M245 360l6 19M262 355l6 19M279 350l6 19M229 350l-5 -18M247 346l-5 -18M264 341l-5 -18M281 337l-5 -18"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <use href="#trail" stroke="var(--road)" stroke-width="14"/>
      <use href="#trail" stroke="var(--route)" stroke-width="8"/>
    </g>
    <text fill="var(--name)" font-size="17" font-style="italic" letter-spacing="2" x="338" y="414">North Harbor</text>
    <g font-size="21" font-weight="650" fill="var(--text)" stroke="var(--land)" stroke-width="5" paint-order="stroke" stroke-linejoin="round">
      <text x="127" y="392">Pier</text><text x="192" y="285">Market</text>
      <text x="313" y="112">Garden</text><text x="425" y="49">Lookout</text>
    </g>
    {pins}
    <circle cx="{x}" cy="{y}" r="30" fill="#0080ff" fill-opacity=".2"/>
    <circle cx="{x}" cy="{y}" r="15" fill="#0075f5" stroke="white" stroke-width="5"/>
    </svg>""")


# Elevation every 100 meters, from the pier to the lookout.
heights = [6, 7, 7, 8, 10, 13, 19, 15, 13, 18, 17, 26, 25, 32, 37, 36, 38,
             41, 53, 58, 55, 68, 68, 74, 77, 73, 71, 74, 77, 82, 93, 91, 90, 95, 100, 95, 98]


def profile_plot(km):
    points = " ".join(f"{12 + 10*i},{120 - value}" for i, value in enumerate(heights))
    return ui.HTML(f"""
    <svg viewBox="0 0 384 156" role="img" aria-label="Elevation rises from 6 m at the pier to 98 m at the lookout"
         style="width:100%">
      <defs>
        <linearGradient id="hill" x2="0" y2="1">
          <stop stop-color="#00ad65" stop-opacity=".68"/>
          <stop offset="1" stop-color="#34c976" stop-opacity=".12"/>
        </linearGradient>
      </defs>
      <path d="M12 22H372M12 70H372M12 120H372" stroke="currentColor" stroke-opacity=".16"/>
      <polygon points="12,120 {points} 372,120" fill="url(#hill)"/>
      <polyline points="{points}" fill="none" stroke="#168748" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="{12 + 100*km}" cy="{120 - heights[round(10*km)]}" r="7" fill="#0075f5" stroke="white" stroke-width="3"/>
      <g font-size="15" fill="currentColor"><text x="8" y="147">Pier</text><text x="376" y="147" text-anchor="end">Lookout</text></g>
    </svg>""")


def symbol(path):
    return ui.HTML(f'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
                   f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
                   f'stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg> ')


app_ui = ui.page_navbar(
    ui.nav_panel("Route", ui.layout_columns(
        ui.output_ui("map"),
        ui.div(ui.card(
            ui.card_header("Harbor walk"),
            ui.input_select("stop", "Stop", list(stops), width="100%"),
            ui.h3(ui.output_text("distance", inline=True)),
            ui.output_text("note"),
            ui.input_action_button("next_stop", "Next stop", class_="btn-primary"),
            ui.tags.small(ui.output_text("estimate", inline=True))
        ), ui.card(ui.card_header(ui.output_text("height_now")), ui.output_ui("profile"))),
        col_widths=(7, 5)),
        icon=symbol("M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17")),
    ui.nav_panel("Itinerary", ui.card(
        ui.card_header("Walking directions"),
        ui.tags.table(ui.tags.thead(ui.tags.tr(*(ui.tags.th(x) for x in ("Stop", "km", "Note")))),
                      ui.tags.tbody(*(ui.tags.tr(ui.tags.td(stop), ui.tags.td(str(km)), ui.tags.td(note))
                                      for stop, (_, _, km, note) in stops.items())), class_="table"),
        ui.tags.small("Illustrative route. Distances are measured from the pier.")),
        icon=symbol("M3 5h1M3 12h1M3 19h1M9 5h12M9 12h12M9 19h12")),
    ui.nav_panel("Pace", ui.card(
        ui.card_header("Plan the walk"),
        ui.input_radio_buttons("pace", "Walking pace", {"3.6": "Easy", "4.8": "Steady", "6": "Brisk"},
                               selected="4.8", inline=True),
        ui.input_slider("breaks", "Break time", 0, 30, 0, step=5, post=" min"),
        ui.input_checkbox("walkback", "Walk back to the pier"),
        ui.h3(ui.output_text("duration", inline=True)),
        ui.output_text("plan")
    ), icon=symbol("M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 3")),
    title="Trail guide", id="view", fillable=False,
)


def server(input, output, session):
    @reactive.calc
    def total():
        return 3.6 - stops[input.stop()][2] + (3.6 if input.walkback() else 0)

    @reactive.calc
    def minutes():
        return round(60 * total() / float(input.pace())) + input.breaks()

    @render.ui
    def profile():
        return profile_plot(stops[input.stop()][2])

    @render.text
    def height_now():
        elevation = heights[round(10 * stops[input.stop()][2])]
        return f"Elevation at {input.stop()} · {elevation} m"

    @render.ui
    def map():
        return route_map(input.stop())

    @render.text
    def distance():
        return f"{total():.1f} km to go"

    @render.text
    def note():
        return stops[input.stop()][3]

    @render.text
    def estimate():
        suffix = "including return" if input.walkback() else "to the lookout"
        return f"{minutes()} min {suffix}"

    @render.text
    def duration():
        return f"{minutes()} min remaining"

    @render.text
    def plan():
        return (f"{total():.1f} km from {input.stop()} at {float(input.pace()):.1f} km/h "
                f"plus {input.breaks()} min for breaks.")

    @reactive.effect
    @reactive.event(input.next_stop)
    def advance():
        names = list(stops)
        ui.update_select("stop", selected=names[(names.index(input.stop()) + 1) % len(names)])

    @reactive.effect
    def label():
        ui.update_action_button("next_stop", label="Restart walk" if input.stop() == "Lookout" else "Next stop")


app = App(app_ui, server)
