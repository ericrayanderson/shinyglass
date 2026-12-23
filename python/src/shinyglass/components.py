"""Accessible navigation, controls, feedback and analytical displays for Shiny."""
from __future__ import annotations

import math
import re

from htmltools import Tag, tags
from shiny import ui

from .workspace import _layout


def glass_surface(*children, material="content", class_=None):
    """Assign a semantic material to one group of components."""
    quiet = {"plain", "content", "canvas", "solid", "subtle"}
    if material not in quiet | {"regular", "clear", "elevated", "prominent"}:
        raise ValueError("Unknown surface material")
    return tags.div(*children, class_=("sg-surface " + (class_ or "")).strip(),
                    data_sg_material=material, data_glass_no_refract="true" if material in quiet else None)


def _group(kind, label, *children):
    return tags.div(*children, class_=f"sg-group sg-{kind}", role="group", aria_label=label)


def glass_toolbar(*children, label="Tools", customize=False, id=None, keys=None, persist=False):
    """Group tools and optionally let users rearrange or hide actions."""
    if not isinstance(customize, bool):
        raise ValueError("customize must be True or False.")
    if customize:
        return _layout(children, "toolbar", id, label, None, keys, persist)
    if persist is not False or keys is not None:
        raise ValueError("Set customize=True for layout options.")
    group = _group("toolbar", label, *children)
    if id is not None:
        group.attrs["id"] = id
    return group


def glass_tabbar(id, label, choices, selected=None):
    return tags.nav(glass_segmented_control(id, label, choices, selected),
                    class_="sg-tabbar", aria_label=label)


def glass_segmented_control(id, label, choices, selected=None):
    return tags.div(ui.input_radio_buttons(id, label, choices, selected=selected, inline=True),
                    class_="sg-choices sg-segments")


def glass_navigation_stack(*children, id=None, selected=None):
    return tags.div(ui.navset_tab(*children, id=id, selected=selected), class_="sg-stack")


def glass_inspector(*children, title="Inspector", open=True):
    return tags.details(tags.summary(title), *children, open=open, class_="sg-inspector")


def glass_command_palette(*children, trigger="Commands", shortcut=False):
    query = tags.input(type="search", class_="sg-command-query", autocomplete="off",
                       placeholder="Find a command", aria_label="Find a command")
    return _dialog("commands", trigger, "Commands", query,
                   tags.div(*children, class_="sg-command-items"), shortcut=shortcut)


def glass_search_field(id, label="Search", value="", placeholder=""):
    return tags.div(ui.input_text(id, label, value, placeholder=placeholder), class_="sg-search")


def glass_breadcrumbs(*children, label="Breadcrumb"):
    rows = [tags.li(item, aria_current="page" if i == len(children) - 1 else None)
            for i, item in enumerate(children)]
    return tags.nav(tags.ol(*rows), class_="sg-breadcrumbs", aria_label=label)


def glass_floating_menu(*children, trigger="Menu"):
    return tags.details(tags.summary(trigger), tags.div(*children, class_="sg-menu-body"),
                        class_="sg-menu")


def glass_dock(*children, label="Quick actions"):
    return _group("dock", label, *children)


def glass_switch(id, label, value=False):
    return tags.div(ui.input_switch(id, label, value), class_="sg-switch")


def glass_slider(id, label, min, max, value, step=None):
    return tags.div(ui.input_slider(id, label, min, max, value, step=step), class_="sg-slider")


def glass_range_slider(id, label, min, max, value, step=None):
    if len(value) != 2 or not value[0] <= value[1]:
        raise ValueError("Use an ordered pair of values.")
    return glass_slider(id, label, min, max, value, step)


def glass_stepper(id, label, value=0, min=None, max=None, step=1):
    return tags.div(ui.input_numeric(id, label, value, min=min, max=max, step=step), class_="sg-stepper")


def glass_picker(id, label, choices, selected=None, multiple=False):
    return ui.input_select(id, label, choices, selected=selected, multiple=multiple)


def glass_date_picker(id, label, value=None):
    return ui.input_date(id, label, value=value)


def glass_date_range(id, label, start=None, end=None):
    return ui.input_date_range(id, label, start=start, end=end)


def _color(value):
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
        raise ValueError("Expected a six-digit hex color.")
    return value


def glass_color_picker(id, label, value="#007aff"):
    field = ui.input_text(id, label, _color(value))
    return tags.div(tags.label(label, tags.input(type="color", value=value, data_sg_picker=id)),
                    tags.div(field, hidden=True), class_="sg-color")


def glass_filter_chips(id, label, choices, selected=None):
    return tags.div(ui.input_checkbox_group(id, label, choices, selected=selected, inline=True),
                    class_="sg-choices sg-chips")


def glass_token_input(id, label, choices=(), selected=None):
    return ui.input_selectize(id, label, choices or [], selected=selected, multiple=True,
                              options={"create": True, "persist": False})


def _dialog(kind, trigger, title, *children, shortcut=False):
    button = tags.button(trigger, type="button", class_="sg-open", aria_haspopup="dialog")
    header = tags.header(tags.strong(title), tags.button("Close", class_="sg-close", type="button"))
    modal = tags.dialog(header, *children, class_=f"sg-dialog sg-{kind}", aria_label=title)
    return tags.div(button, modal, class_="sg-dialog-host", data_sg_shortcut="true" if shortcut else None)


def glass_sheet(*children, trigger="Open", title="Details"):
    return _dialog("sheet", trigger, title, *children)


def glass_bottom_sheet(*children, trigger="Open", title="Details"):
    return _dialog("bottom-sheet", trigger, title, *children)


def glass_popover(trigger, *children, title=None):
    return ui.popover(trigger, *children, title=title)


def glass_notification(message, title=None):
    return tags.div(tags.strong(title), message, role="status", class_="sg-notification")


def glass_toast(message, duration=0):
    if not math.isfinite(duration) or duration < 0:
        raise ValueError("Use a non-negative duration.")
    return tags.div(message, tags.button("Dismiss", type="button", class_="sg-dismiss"),
                    class_="sg-toast", role="status", data_sg_duration=str(duration))


def glass_progress(value=None, max=100, label="Progress"):
    if not math.isfinite(max) or max <= 0 or (value is not None and not 0 <= value <= max):
        raise ValueError("Progress must be between zero and a positive maximum.")
    return tags.progress(aria_label=label, class_="sg-progress", value=value, max=max)


def glass_skeleton(lines=3, label="Loading"):
    if not 1 <= lines <= 100:
        raise ValueError("Use 1 to 100 lines.")
    return tags.div(*(tags.span() for _ in range(lines)), class_="sg-skeleton",
                    role="status", aria_label=label)


def glass_empty_state(*children, title="No results", message=None):
    return tags.div(tags.strong(title), message, *children, role="status", class_="sg-empty")


def glass_error_state(message, *children, title="Something went wrong"):
    return tags.div(tags.strong(title), message, *children, role="alert", class_="sg-error")


def glass_confirmation_dialog(id, trigger, title, message, confirm="Confirm"):
    return _dialog("confirm", trigger, title, tags.p(message),
                   ui.input_action_button(id, confirm, class_="sg-confirm-action"))


def glass_metric(label, value, unit=None, previous=None):
    return tags.div(tags.span(label), tags.strong(value, " " if unit else None, tags.small(unit), class_="sg-numeric"),
                    glass_trend(value, previous, unit) if previous is not None else None,
                    class_="sg-metric")


def glass_metric_group(*children, label="Key figures"):
    return _group("metrics", label, *children)


def glass_sparkline(values, label="Trend", area=False):
    """Draw a compact trend, optionally filling to the zero baseline."""
    if len(values) < 2 or not all(map(math.isfinite, values)):
        raise ValueError("At least two finite numbers are required.")
    if not isinstance(area, bool):
        raise ValueError("area must be True or False.")
    lo, hi = min(values), max(values)
    if area:
        lo, hi = min(lo, 0), max(hi, 0)

    def scale(v):
        return 16 if hi == lo else 30 - 28 * ((v - lo) / (hi - lo))

    series = [scale(v) for v in values]
    points = " ".join(f"{2 + 116*i/(len(series)-1):.2f},{y:.2f}" for i, y in enumerate(series))
    line = Tag("polyline", points=points, fill="none", stroke="currentColor",
               stroke_width="2", stroke_linejoin="round")
    shade = None
    if area:
        shade = Tag("polygon", points=f"2,{scale(0):.2f} {points} 118,{scale(0):.2f}",
                    fill="currentColor", fill_opacity=".12")
    return tags.svg(shade, line, viewBox="0 0 120 32", class_="sg-sparkline", role="img",
                    aria_label=label + " " + ", ".join(map(str, values)))


def glass_trend(value, previous, unit=None):
    delta = value - previous
    if not math.isfinite(delta):
        raise ValueError("Use two finite numbers.")
    direction = "Up" if delta > 0 else "Down" if delta < 0 else "Unchanged"
    return tags.span(f"{direction} {abs(delta)}", unit, class_="sg-trend sg-numeric")


def glass_legend(labels, colors):
    if len(labels) != len(colors):
        raise ValueError("Supply one color per label.")
    return tags.ul(*(tags.li(tags.span(style=f"background:{_color(c)}", aria_hidden="true"), l)
                     for l, c in zip(labels, colors)), class_="sg-legend")


def glass_filter_bar(*children, label="Filters"):
    return _group("filters", label, *children)


def glass_summary(title, *children):
    return tags.section(tags.h3(title), *children, class_="sg-summary")


def glass_activity_feed(items, label="Activity"):
    return tags.ol(*(tags.li(item) for item in items), aria_label=label, class_="sg-feed")


def glass_timeline(items, label="Timeline"):
    return tags.ol(*(tags.li(item) for item in items), aria_label=label, class_="sg-timeline")


def glass_status_badge(label, status="neutral"):
    if status not in ("neutral", "success", "warning", "danger"):
        raise ValueError("Unknown status")
    return tags.span(label, class_="sg-badge", data_sg_status=status)
