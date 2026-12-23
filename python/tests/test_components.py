"""Render every component with real Shiny tags, including namespaced controls."""
import pytest
from shiny import ui
import shinyglass as g


def test_component_gallery():
    page = ui.page_fluid(
        g.glass_toolbar(g.glass_search_field("search")),
        g.glass_tabbar("period", "Period", ["Week", "Month"]),
        g.glass_navigation_stack(ui.nav_panel("A", "Hello")),
        g.glass_inspector(g.glass_switch("visible", "Show")),
        g.glass_command_palette(ui.input_action_button("open", "Open")),
        g.glass_breadcrumbs("A", "B"), g.glass_floating_menu("Item"),
        g.glass_dock("Quick"), g.glass_slider("vol", "Volume", 0, 10, 3),
        g.glass_range_slider("cost", "Cost", 0, 10, (1, 3)),
        g.glass_stepper("qty", "Quantity"),
        g.glass_picker("region", "Region", ["North"]),
        g.glass_date_picker("day", "Day"), g.glass_date_range("dates", "Dates"),
        g.glass_color_picker("ink", "Ink"), g.glass_filter_chips("tags", "Tags", ["A"]),
        g.glass_token_input("names", "Names"),
        g.glass_sheet("Tools"), g.glass_bottom_sheet("Details"),
        g.glass_popover(ui.tags.button("Help"), "Help text"),
        g.glass_notification("Ready"), g.glass_toast("Saved"), g.glass_progress(50),
        g.glass_skeleton(), g.glass_empty_state(), g.glass_error_state("Try again"),
        g.glass_confirmation_dialog("ok", "Publish", "Sure?", "<danger>"),
        g.glass_metric_group(g.glass_metric("Orders", 5, previous=10)),
        g.glass_sparkline([4, 4]), g.glass_legend(["R"], ["#006747"]),
        g.glass_filter_bar("Filters"), g.glass_summary("Team", "Hello"),
        g.glass_activity_feed(["One"]), g.glass_timeline(["Two"]),
        g.glass_surface(g.glass_status_badge("On track", "success")),
        theme=g.glass_theme(design="adaptive"))
    html = str(page)
    for part in ("<dialog", 'id="region"', 'id="ink"', 'id="ok"', "&lt;danger&gt;",
                 "Down 5", "sg-sparkline", "sg-segments", "sg-badge", "sg-command-query"):
        assert part in html


def test_component_bounds():
    with pytest.raises(ValueError):
        g.glass_progress(110)
    with pytest.raises(ValueError):
        g.glass_legend(["R"], ["#bad;position:absolute"])
    with pytest.raises(ValueError):
        g.glass_sparkline([0, float("nan")])


def test_chart_palette():
    assert g.glass_palette(3, "diverging")[1] == "#F0F1F3"
    assert g.glass_palette(2, "sequential", reverse=True) == ["#142654", "#E6F5FA"]
    assert len(set(g.glass_palette(8))) == 8
    with pytest.raises(ValueError):
        g.glass_palette(9)
