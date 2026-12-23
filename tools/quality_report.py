"""Summarize Playwright artifacts as a portable report with audit evidence."""
import argparse
import html
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("results", type=Path, nargs="?", default=Path("inst/scripts/browser/test-results"))
args = parser.parse_args()
root = args.results
reports = sorted(root.glob("*/axe-*.json"))
ratios = sorted(root.glob("*/contrast.json"))
brands = sorted(root.glob("*/contrast-*.json"))
stress = sorted(root.glob("*/stress.json"))
photos = sorted(root.glob("*/gallery.png"))


def read(path):
    return json.loads(path.read_text())


def link(path):
    return html.escape(path.relative_to(root).as_posix(), quote=True)


rows = []
for path in reports:
    report = read(path)
    unresolved = ", ".join(x["id"] for x in report["incomplete"]) or "None"
    rows.append(f'<tr><td><a href="{link(path)}">{html.escape(path.parent.name)} / '
                f'{path.stem[4:]}</a></td><td>{len(report["passes"])}</td>'
                f'<td>{len(report["violations"])}</td><td>{html.escape(unresolved)}</td></tr>')
sections = []
for path in ratios + brands:
    data = read(path)
    sections.append(f'<p><a href="{link(path)}">{html.escape(path.parent.name)}</a> · '
                    f'{len(data)} labels · minimum {min(x["ratio"] for x in data):.2f} to 1</p>')
for path in sorted(root.glob("*/delivery.json")):
    data = read(path)
    total = sum(x['bytes'] for x in data)
    compressed = sum(x['gzip'] for x in data)
    sections.append(f'<p><a href="{link(path)}">Default app scripts, {html.escape(path.parent.name)}</a> · '
                    f'{total:,} bytes · {compressed:,} bytes with gzip</p>')
for path in stress:
    data = read(path)
    delta = data['after']['usedSize'] - data['before']['usedSize']
    sections.append(f'<p><a href="{link(path)}">Render and removal stress test</a> · '
                    f'{len(data["runs"])} rounds · retained heap change {delta/1048576:.2f} MiB</p>')
figures = "".join(f'<a href="{link(p)}"><img src="{link(p)}" alt="{html.escape(p.parent.name)}"></a>'
                  for p in photos)
report = f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Glass quality report</title>
<style>body{{font:16px/1.55 system-ui;color:#152336;background:#f6f8fa;max-width:72rem;margin:auto;padding:1rem}}
a{{color:#035b9a}}img{{width:23%;vertical-align:top;margin:1%}}section{{overflow:auto}}
table{{border-collapse:collapse;width:100%;background:white}}td,th{{text-align:left;padding:.6rem;border-bottom:1px solid #ccd5dc}}
</style><main><h1>Glass gallery quality report</h1>
<p>Collected {len(rows)} of 63 browser audits, {len(ratios)} of 3 basic contrast reports,
{len(brands)} of 18 live accent reports,
{len(photos)} of 4 screenshots and {len(stress)} of 1 Chromium stress reports.
Missing results require investigation. Inspect incomplete items manually.</p>
<h2>Rendered text and performance</h2>{''.join(sections)}
<h2>Appearance</h2>{figures}
<h2>Automated accessibility checks</h2><section><table><thead><tr><th>Test</th><th>Passed rules</th>
<th>Violations</th><th>Manual review</th></tr></thead><tbody>{''.join(rows)}</tbody></table></section>
<p>These results cover the example gallery. They do not establish WCAG conformance
for arbitrary applications or verify assistive technology on real devices.</p></main></html>"""
root.mkdir(exist_ok=True, parents=True)
(root / "index.html").write_text(report)
