"""Mobile navigation preserving the host page's control bindings."""
from htmltools import HTMLDependency, TagList, tags

from ._assets import runtime_dir
from ._version import __version__


def glass_mobile(title=None, navigation="auto", sidebar="sheet", swipe=False, haptics=False, sticky=True):
    """Place once in the page header to opt in to touch adaptations."""
    if navigation not in {"auto", "bottom", "inline"} or sidebar not in {"sheet", "inline"}:
        raise ValueError("Unknown mobile navigation or sidebar setting")
    if not all(isinstance(v, bool) for v in (swipe, haptics, sticky)):
        raise ValueError("Mobile switches must be booleans")
    return TagList(
        HTMLDependency(name="shinyglass-mobile", version=__version__,
                       source={"subdir": str(runtime_dir())},
                       script={"src": "glass-mobile.js"}, all_files=False),
        tags.div(class_="sg-mobile-options", hidden=True,
                 data_navigation=navigation, data_sidebar=sidebar,
                 data_swipe=str(swipe).lower(), data_haptics=str(haptics).lower(),
                 data_sticky=str(sticky).lower()),
        tags.h1(title, class_="sg-heading") if title is not None else None,
    )
