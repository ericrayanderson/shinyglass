"""Check the built pkgdown site with the same file boundary as GitHub Pages."""
import argparse
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = urlsplit("https://ericrayanderson.github.io/shinyglass/")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = Counter()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if not value:
                continue
            if key == "id":
                self.ids[value] += 1
            elif key in ("href", "src", "poster", "data-src"):
                self.links.append((self.getpos()[0], value.strip()))


def local_target(root, source, link):
    url = urlsplit(link)
    if url.scheme == "file":
        raise ValueError("outside the published site")
    if url.netloc and url.hostname != SITE.hostname:
        return None
    if url.scheme and url.scheme not in ("http", "https"):
        return None
    path = unquote(url.path)
    if path.startswith("/"):
        if path == SITE.path.rstrip("/"):
            path = SITE.path
        if not path.startswith(SITE.path):
            if url.netloc:  # Absolute URL for another project on the same host.
                return None
            raise ValueError("outside the published site")
        target = root / path.removeprefix(SITE.path)
    else:
        target = source.parent / path if path else source
    target = target.resolve()
    if target.is_dir():
        target = (target / "index.html").resolve()
    # Checking only is_file() lets a sibling in the checkout mask a 404.
    if not target.is_relative_to(root):
        raise ValueError("outside the published site")
    # The visual QA workflow publishes this page separately.
    if not (root / "quality").exists() and target in (
        root / "quality", root / "quality/index.html"
    ):
        return None
    if not target.is_file():
        raise ValueError("missing file")
    return target, unquote(url.fragment).split(":~:text=", 1)[0]


def check(site):
    root = site.resolve()
    if not (root / "index.html").is_file():
        raise ValueError(f"Missing site index in {root}")
    pages = {p: Page(p) for p in sorted(root.rglob("*.html"))}
    errors = []
    count = 0
    for source, page in pages.items():
        name = source.relative_to(root)
        for anchor, occurrences in page.ids.items():
            if occurrences > 1:
                errors.append(f"{name} has {occurrences} elements with id {anchor!r}")
        for line, link in page.links:
            try:
                result = local_target(root, source, link)
                if result is None:
                    continue
                count += 1
                target, anchor = result
                if anchor and target in pages and anchor not in pages[target].ids:
                    raise ValueError("missing fragment")
            except ValueError as error:
                errors.append(f"{name}:{line} {link!r} ({error})")
    if errors:
        raise ValueError("\n".join(errors))
    return len(pages), count


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, nargs="?", default=Path("docs"))
    try:
        pages, links = check(parser.parse_args().site)
    except ValueError as error:
        raise SystemExit(str(error)) from error
    print(f"Checked {pages} pages and {links} local references")
