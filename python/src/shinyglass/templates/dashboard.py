"""A rearrangeable energy dashboard with sample data."""
from shiny import reactive, render, ui
from shinyglass import (
    glass_app, glass_dashboard, glass_icon, glass_metric,
    glass_metric_group, glass_shortcut, glass_sparkline,
)

solar = [12, 18, 24, 26, 21, 14, 18]
usage = [23, 22, 24, 29, 28, 21, 23]
net = sum(usage) - sum(solar)

app_ui = ui.page_fluid(
    ui.head_content(ui.tags.style("""
        main { max-width: 66rem; margin: auto; padding-block: 1rem; }
        .sg-layout-item .sg-sparkline { width: 100%; }
        [data-sg-key=Solar] .sg-sparkline { color: #bc5800; }
        [data-glass-preset=dark] [data-sg-key=Solar] .sg-sparkline { color: #ffad40; }
        .sg-sparkline polyline { vector-effect: non-scaling-stroke; stroke-width: 3; }
        .sg-layout-item small { font-variant-numeric: tabular-nums; }
    """)),
    ui.tags.main(
        ui.h1("Home energy"),
        ui.p("One sample week, Monday to Sunday"),
        glass_dashboard(
            ui.card(
                ui.card_header(glass_icon("sun"), "Solar production"),
                glass_metric("Generated", sum(solar), "kWh"),
                glass_sparkline(solar, label="Daily generation in kWh", area=True),
                ui.tags.small("Peak on Thursday at 26 kWh"),
            ),
            ui.card(
                ui.card_header(glass_icon("pulse"), "Household use"),
                glass_metric("Consumed", sum(usage), "kWh"),
                glass_sparkline(usage, label="Daily consumption in kWh", area=True),
                ui.tags.small("Peak on Thursday at 29 kWh"),
            ),
            ui.card(
                ui.card_header(glass_icon("chart"), "Energy cost"),
                ui.output_ui("cost"),
                ui.p("This simple estimate credits solar output at the purchase rate."),
            ),
            ui.card(
                ui.card_header(glass_icon("edit"), "Scenario"),
                ui.input_numeric("rate", "Price per kWh in cents", 20, min=0, max=200, width="100%"),
                glass_shortcut(ui.input_action_button("clear", "Reset price"), "Mod+Enter"),
            ),
            id="energy", keys=["Solar", "Usage", "Estimate", "Rate"], persist=True,
        ),
    ),
    lang="en", title="Home energy",
)


def server(input, output, session):
    @reactive.effect
    @reactive.event(input.clear)
    def reset():
        ui.update_numeric("rate", value=20)

    @render.ui
    def cost():
        price = input.rate()
        if price is None or not 0 <= price <= 200:
            return "Choose a price from 0 to 200 cents."
        return glass_metric_group(
            glass_metric("Net grid use", net, "kWh"),
            glass_metric("After solar", f"${net * price / 100:.2f}"),
        )


app = glass_app(app_ui, server)
