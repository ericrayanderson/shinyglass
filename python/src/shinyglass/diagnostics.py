"""Opt-in, in-browser theme and accessibility diagnostics."""

from htmltools import HTMLDependency, tags

from ._assets import runtime_dir
from ._version import __version__


def glass_diagnostics(label: str = "Inspect app"):
    """Inspect the current app without changing its server or sending measurements.

    The optional button shows appearance details, CSS tokens, a sample of
    visible controls, and a user-initiated frame timing measurement. These
    checks are for local review, not an accessibility certification.
    """
    if not isinstance(label, str) or not label.strip():
        raise ValueError("Supply a nonempty button label.")
    dep = HTMLDependency(
        name="shinyglass-diagnostics", version=__version__,
        source={"subdir": str(runtime_dir())},
        script={"src": "glass-diagnostics.js"},
        stylesheet={"href": "glass-diagnostics.css"}, all_files=False,
    )
    return tags.button(
        dep, label, type="button", class_="btn btn-default",
        data_sg_inspect="true", aria_haspopup="dialog",
    )
