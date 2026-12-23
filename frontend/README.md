# Frontend maintenance

Edit the numbered files in this directory. The numeric prefix fixes cascade
and initialization order. The runtime and optics folders each share a
private closure. Keep shared entry points on `window.shinyglass` so a
second installed copy of a module is unnecessary. Build complete files
before linting. The catalog drives both languages' token metadata and scene
labels.

Run from the repository root using Python 3.12, the dependencies from
`python/pyproject.toml` and Node 22.

```sh
python tools/frontend.py
python python/scripts/vendor_assets.py
python tools/frontend.py --check
python tools/api_parity.py
cd inst/scripts/browser
npm ci
npx playwright install chromium
npx playwright test
```

Commit generated assets with their source. The R tarball and Python wheel
do not need a Node runtime. The R package still compiles theme Sass through
bslib so host variables and fonts survive composition.

## Runtime contract

The early head script sets `data-glass-*` on the document root before
paint. The runtime reads that state, owns media listeners and input
bindings, and exposes setters. The optics bundle applies progressive
enhancements when supported. The Shiny message type is `shinyglass`.
Each update is a partial object using the arguments of
`update_glass_theme()` except session. Missing fields retain their current
state. A string remains a legacy preset message. The resolved appearance
travels back through `glass_resolved_preset`. New fields must work when
absent, survive reconnect, and be tested with a namespaced input.

## Compatibility

Keep old calls working through 1.x. Document replacements and warn for at
least one minor release before removing an API in a major release. Keep
legacy message handling until both the R and Python adapters have migrated.
Use component classes prefixed with `sg-` for new markup and scope all
optional styles to a material, component, or design. Never change a host's
input IDs or infer a user's appearance preferences from sensitive data.
