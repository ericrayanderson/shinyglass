"""Publish aggregate QA evidence and the four fixed, synthetic gallery views.

Never copy the raw test-results directory into Pages. It can contain test logs,
session URLs, network traces and complete HTML from accessibility failures.
"""
import argparse
import collections
import csv
import datetime
import html
import json
import math
import os
from pathlib import Path
import re
import shutil
import statistics
from string import Template

HERE = Path(__file__).resolve().parent
BROWSERS = ("chromium", "firefox", "webkit")
NAMES = dict(zip(BROWSERS, ("Chromium", "Firefox", "WebKit")))
SURFACES = {
    "choices": "Radio and checkbox groups",
    "bslib-desktop": "bslib desktop", "bslib-phone": "bslib phone",
    "feedback": "Feedback", "form-panel": "Form panel", "inputs": "Controls",
    "overview": "Gallery", "ranges": "Slider keyboard controls", "settings": "Settings",
    "shiny-desktop": "Shiny desktop", "shiny-phone": "Shiny phone",
}
REPO = "https://github.com/ericrayanderson/shinyglass"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def expect(condition, message):
    if not condition:
        raise ValueError(message)


def one(parent, pattern):
    matches = list(parent.glob(pattern))
    expect(len(matches) == 1, f"Expected one {pattern} under {parent}, found {len(matches)}")
    return matches[0]


def engine(path):
    browser = path.parent.name.split("-")[-1]
    expect(browser in BROWSERS, f"Unknown browser in {path}")
    return browser


def audits(root):
    rows = []
    for path in sorted(root.glob("*/axe-*.json")):
        data = read(path)
        name = path.stem[4:]
        expect(name in SURFACES, f"Unexpected audit {name}")
        scheme = "default" if name == "ranges" else re.search(r"-(light|dark)(?:-|$)", path.parent.name)
        expect(scheme, f"Unlabelled appearance for {path}")
        mode = "default" if name == "ranges" else scheme.group(1)
        rules = [entry["id"] for entry in data["incomplete"]]
        rows.append(dict(browser=engine(path), surface=name, mode=mode, rules=len(data["passes"]),
                         violations=len(data["violations"]), review=rules))
    expected = {(b, s, m) for b in BROWSERS for s in SURFACES
                for m in (["default"] if s == "ranges" else ["light", "dark"])}
    found = {(r["browser"], r["surface"], r["mode"]) for r in rows}
    expect(found == expected and len(rows) == len(expected),
           f"Audit inventory mismatch. Missing {sorted(expected - found)}")
    return sorted(rows, key=lambda row: (row["browser"], row["surface"], row["mode"]))


def contrast(root):
    headings = read(one(root, "*/pdf.json"))["samples"]
    groups = {"Gallery labels": [], "Accent controls": [], "Printed headings": headings}
    for pattern, group, total in [("*/contrast.json", "Gallery labels", 1),
                                  ("*/contrast-*.json", "Accent controls", 6)]:
        files = sorted(root.glob(pattern))
        expect(collections.Counter(map(engine, files)) == {b: total for b in BROWSERS},
               f"Incomplete contrast evidence for {group}")
        for path in files:
            data = read(path)
            expect(data, f"No samples in {path}")
            groups[group].extend(data)
    result = []
    for group, values in groups.items():
        expect(values, f"No samples for {group}")
        ratios = [row["ratio"] for row in values]
        expect(all(math.isfinite(x) and 1 <= x <= 21 for x in ratios), "Invalid contrast ratio")
        failures = sum(row["ratio"] < row.get("floor", 4.5) for row in values)
        result.append(dict(name=group, samples=len(values), minimum=min(ratios), below=failures))
    return result


def snapshot(root, sessions, sizes, revision, run):
    expect(re.fullmatch(r"[0-9a-f]{40}", revision), "Use a full source revision")
    expect(not run or run.isdigit(), "Invalid workflow run ID")
    versions = {}
    with (root / "packages.csv").open(encoding="utf-8") as stream:
        for row in csv.DictReader(stream):
            if row["Host"] in {"shiny", "bslib"}:
                versions[row["Host"]] = row["Installed"]
                versions["R"] = row["R"]
    expect(set(versions) == {"shiny", "bslib", "R"}, "Missing R package versions")
    report = read(one(root, "*/stress.json"))
    history = read(one(sessions, "*/session.json"))
    expect(len(history) >= 2, "No session comparison")
    start, finish = history[0], history[-1]
    cycles = finish["cycles"] - start["cycles"]
    expect(cycles > 0, "No measured session cycles")
    growth = {variant: {key: finish[variant][key] - start[variant][key]
                        for key in ("nodes", "jsEventListeners", "usedSize")}
              for variant in ("glass", "plain")}
    delivery = {}
    for f in root.glob("*/delivery.json"):
        delivery[engine(f)] = sum(x["gzip"] for x in read(f))
    expect(set(delivery) == set(BROWSERS), "Missing network delivery evidence")
    return dict(revision=revision, run=run, versions=versions,
                timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                audits=audits(root), contrast=contrast(root), budgets=read(sizes), delivery=delivery,
                cycles=cycles, warmup=start["cycles"], growth=growth,
                stress=dict(rounds=len(report["runs"]),
                            render=statistics.median(r["render"] for r in report["runs"]),
                            update=statistics.median(r["update"] for r in report["runs"])))


def row(items, attr=""):
    return "<tr" + attr + ">" + "".join("<td>" + html.escape(str(x)) + "</td>" for x in items) + "</tr>"


def html_report(data):
    a = data["audits"]
    audit_rows = []
    for r in a:
        browser, mode = r["browser"], r["mode"]
        audit_rows.append(row([NAMES[browser], SURFACES[r["surface"]], mode.title(), r["rules"],
                               r["violations"], ", ".join(r["review"]) or "None"],
                              f' data-browser="{browser}" data-mode="{mode}" data-review="{int(bool(r["review"]))}"'))
    count = sum(r["samples"] for r in data["contrast"])
    contrast_rows = "".join(row([v["name"], f'{v["samples"]:,}', f'{v["minimum"]:.2f} to 1', v["below"]])
                            for v in data["contrast"])
    checks = sum(r["violations"] for r in a)
    manual = sum(bool(r["review"]) for r in a)
    budgets = []
    for name, spec in sorted(data["budgets"].items()):
        budgets.append(row([name, f'{spec["gzip"]:,}', f'{spec["budget"]:,}',
                            f'{100 * spec["gzip"] / spec["budget"]:.0f}%']))
    growth = []
    for key, label in (("glass", "shinyglass"), ("plain", "Plain bslib")):
        g = data["growth"][key]
        growth.append(row([label, f'{g["nodes"]:+,}', f'{g["jsEventListeners"]:+,}',
                           f'{g["usedSize"]/1048576:+.2f} MiB']))
    revision = data["revision"]
    url = f'{REPO}/actions/runs/{data["run"]}' if data["run"] else f"{REPO}/actions/workflows/visual-qa.yaml"
    template = Template((HERE / "dashboard/index.html").read_text(encoding="utf-8"))
    return template.substitute(
        revision=revision[:8], source=REPO + "/commit/" + revision, repo=REPO,
        workflow=url, generated=data["timestamp"][:16].replace("T", " ") + " UTC",
        packages=html.escape(" · ".join(f"{n} {data['versions'][n]}" for n in ("R", "shiny", "bslib"))),
        audits=len(a), violations=checks, manual=manual, samples=f"{count:,}", rows="".join(audit_rows),
        contrast=contrast_rows, sizes="".join(budgets), growth="".join(growth),
        delivered=f'{max(data["delivery"].values())/1024:.1f}', cycles=data["cycles"],
        warmup=data["warmup"], rounds=data["stress"]["rounds"],
        render=round(data["stress"]["render"]), update=round(data["stress"]["update"]))


def publish(output, root, sessions, sizes, revision, run=""):
    data = snapshot(root, sessions, sizes, revision, run)
    html_text = html_report(data)
    pictures = {}
    for width in (390, 1280):
        for mode in ("dark", "light"):
            file = one(root, f"regression-gallery-pixels-{width}-{mode}-chromium/gallery.png")
            expect(file.read_bytes().startswith(b"\x89PNG\r\n\x1a\n"), "Missing reference image")
            pictures[f"gallery-{width}-{mode}.png"] = file
    output.mkdir(parents=True, exist_ok=True)
    expect(not any(output.iterdir()), "Use a new or empty output directory")
    for name, source in pictures.items():
        shutil.copyfile(source, output / name)
    (output / "index.html").write_text(html_text, encoding="utf-8")
    (output / "evidence.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--results", required=True, type=Path)
    parser.add_argument("--sessions", required=True, type=Path)
    parser.add_argument("--sizes", type=Path, default=Path("frontend/dist/sizes.json"))
    parser.add_argument("--revision", default=os.getenv("GITHUB_SHA", ""))
    parser.add_argument("--run", default=os.getenv("GITHUB_RUN_ID", ""))
    args = parser.parse_args()
    publish(args.output, args.results, args.sessions, args.sizes, args.revision, args.run)
