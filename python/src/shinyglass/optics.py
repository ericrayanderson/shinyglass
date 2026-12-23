"""Optional local optics. Only image lenses load the image processor."""

from htmltools import HTMLDependency, tags

from ._assets import runtime_dir
from ._version import __version__


def glass_lens(*children, profile="regular", image=None, renderer="auto", class_=None):
    """Give foreground controls a lens over the page or a decorative image.

    Use renderer="webgl" with a same-origin image to request the shader.
    Text and controls remain standard HTML in both rendering paths.
    """
    if profile not in {"regular", "thin", "deep", "crystal"}:
        raise ValueError("Unknown lens profile")
    if renderer not in {"auto", "webgl"}:
        raise ValueError("Unknown lens renderer")
    if image is None and renderer == "webgl":
        raise ValueError("WebGL rendering requires an image")
    layer = []
    if image is not None:
        if not isinstance(image, str) or not image.strip():
            raise ValueError("Supply a nonempty image URL")
        layer = [
            HTMLDependency(name="shinyglass-lens", version=__version__,
                           source={"subdir": str(runtime_dir() / "lens")},
                           script={"src": "glass-lens.js"}, all_files=True),
            tags.img(class_="sg-environment", src=image, alt="", loading="lazy", decoding="async"),
            tags.canvas(class_="sg-reflection", aria_hidden="true"),
        ]
    return tags.div(*layer, *children, class_=("sg-surface sg-lens " + (class_ or "")).strip(),
                    data_sg_material="regular", data_sg_lens=profile,
                    data_sg_image=renderer if image is not None else None)
