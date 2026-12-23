"""Mobile navigation preserving the host page's control bindings."""
from htmltools import HTMLDependency, TagList, tags
from shiny import ui

from ._assets import runtime_dir
from ._version import __version__


def glass_mobile(title=None, navigation="auto", sidebar="sheet", swipe=False, haptics=False, sticky=True,
                 installable=False):
    """Place once in the page header to opt in to touch adaptations."""
    if navigation not in {"auto", "bottom", "inline"} or sidebar not in {"sheet", "inline"}:
        raise ValueError("Unknown mobile navigation or sidebar setting")
    if not all(isinstance(v, bool) for v in (swipe, haptics, sticky, installable)):
        raise ValueError("Mobile switches must be booleans")
    head = None
    if installable:
        head = ui.head_content(
            tags.link(rel="manifest", href="./sg-manifest.webmanifest",
                      crossorigin="use-credentials"),
            tags.link(rel="apple-touch-icon", href="./sg-icon-180.png"),
            tags.link(rel="icon", href="./sg-icon-192.png"),
            tags.meta(name="mobile-web-app-capable", content="yes"),
            tags.script(src="./sg-install.js", defer=True),
        )
    return TagList(
        head,
        HTMLDependency(name="shinyglass-mobile", version=__version__,
                       source={"subdir": str(runtime_dir())},
                       script={"src": "glass-mobile.js"}, all_files=False),
        tags.div(class_="sg-mobile-options", hidden=True,
                 data_navigation=navigation, data_sidebar=sidebar,
                 data_swipe=str(swipe).lower(), data_haptics=str(haptics).lower(),
                 data_sticky=str(sticky).lower()),
        tags.h1(title, class_="sg-heading") if title is not None else None,
    )
