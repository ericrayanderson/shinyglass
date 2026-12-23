# shinyglass for HTML

Link [glass.css](glass.css) after the host stylesheet. This build uses CSS
only. It has no runtime, fonts, tracking, CDN or package dependencies.
Open [example.html](example.html) for a working page under a policy that
blocks scripts and inline styles.

```html
<link rel="stylesheet" href="glass.css">
<main class="sg-page">
  <h1>Lake conditions</h1>
  <nav class="sg-toolbar" aria-label="Sections">
    <a href="#today" aria-current="page">Today</a>
    <a href="#week">This week</a>
  </nav>
  <article class="sg-content" id="today">63°F and clear</article>
  <details class="sg-content" id="week"><summary>Forecast</summary>Cooler Friday.</details>
</main>
```

For a bundler, install the checkout's `web` directory as a local npm
package. Import `@ericrayanderson/shinyglass/glass.css`. The stylesheet
also styles common Bootstrap controls, cards, tables and toolbars on the
page. Use real links, inputs and buttons. Provide navigation, disclosure
and dialog behavior using your host or native HTML elements.

Appearance follows the system. Add `data-glass-preset="light"` or
`"dark"` on the document element, or load `light.css` or `dark.css`
after the base stylesheet to pin the mode. Native focus, forced colors,
reduced motion, reduced transparency and print have CSS fallbacks.
Use `--sg-tint-ink` for links and `--sg-solid` for the background of
white-label actions. Verify contrast in both appearances.

Build from the repository root with `python tools/portable.py` using
the same libsass version as the Python frontend build. Run
`python tools/portable.py --check` and `npm pack ./web` to verify
the distributable. The R and Python runtimes provide the optional live
controls, phone navigation, refraction and theme messages.
