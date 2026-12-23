"""Include standalone tools and individual app pages in pkgdown search."""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs"


def records(site, base):
    yield {
        "dir": "Designer",
        "path": base + "/designer/index.html",
        "id": "settings",
        "title": "Theme designer",
        "previous_headings": "",
        "what": "Theme designer",
        "text": "Profiles logo import export color accent palette materials type spacing code R Python",
    }
    yield {
        "dir": "Get started",
        "path": base + "/walkthrough/index.html",
        "id": "demo",
        "title": "Change one line in a Shiny app",
        "previous_headings": "",
        "what": "Trail guide walkthrough",
        "text": "Video captions transcript shinyApp to glass_app existing app.R server one line R",
    }
    examples = json.loads((site / "community/examples.json").read_text(encoding="utf-8"))
    with (site / "designer/engine/outline.json").open(encoding="utf-8") as file:
        symbols = json.load(file)
    yield {
        "dir": "Design",
        "path": base + "/icons/index.html",
        "id": "library",
        "title": "Icon library",
        "previous_headings": "",
        "what": "Browse icons",
        "text": "glass_icon glass_icon_names copy R Python SVG button tab label " + " ".join(symbols),
    }
    for item in examples:
        yield {
            "dir": "Community",
            "path": base + "/community/index.html",
            "id": item["app"],
            "title": "Community examples",
            "previous_headings": "",
            "what": html.escape(item["title"]),
            "text": " ".join([item["profile"], item["color"], item["summary"],
                              "dreamRs Shiny profile download R Python"]),
        }
    apps = json.loads((site / "gallery/starters.json").read_text(encoding="utf-8"))
    for app in apps["apps"]:
        yield {
            "dir": "Gallery",
            "path": base + "/gallery/index.html",
            "id": "app-" + app["name"],
            "title": "Shiny apps",
            "previous_headings": "",
            "what": html.escape(app["title"]),
            "text": " ".join([app["name"], app["description"], "R Python example app download"]),
        }


def index(site=SITE):
    path = site / "search.json"
    items = json.loads(path.read_text(encoding="utf-8"))
    base = next(i["path"].split("/reference/")[0] for i in items
                if isinstance(i.get("path"), str) and "/reference/" in i["path"])
    extra = list(records(site, base))
    for entry in extra:
        if not (site / entry["path"][len(base)+1:]).is_file():
            raise ValueError(f"Missing search result {entry['path']}")
    paths = {entry["path"] for entry in extra}
    previous = [i for i in items if isinstance(i.get("path"), str) and i["path"] not in paths]
    for item in previous:
        if not item.get("dir"):
            item["dir"] = "Documentation"
    path.write_text(json.dumps(previous + extra, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Indexed {len(extra)} app and tool pages in {path}")


if __name__ == "__main__":
    index()
