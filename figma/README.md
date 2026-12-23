# shinyglass for Figma Design

Use the two Field guide SVGs as reference screens in any design tool.
Drag either file into a canvas to edit its shapes. They use flat translucent
fills. For reusable components and editable glass effects, run the local
generator in Figma Design.

## Make a local library

1. Unzip the download. In Figma's desktop app, open a blank design file.
2. Choose **Plugins → Development → New plugin**. Create a Figma Design
   plugin that runs once without a UI. Save it in a new folder. Figma
   creates a local manifest with your own plugin ID.
3. Copy the downloaded `code.js` into that folder, replacing the sample
   script. Check that `main` in `manifest.json` is `"code.js"`. Keep the
   ID that Figma assigned. There is no need to install dependencies, compile,
   authorize network access or publish anything.
4. Under **Plugins → Development**, run your new plugin. It uses Inter
   Regular, Semi Bold and Bold. The two Field guide frames are selected.
   Zoom out to see their source components on the left.

The library has 10 component sets with 28 light and dark variants. Select
a tab bar, segmented control or switch instance and change **State**.
Change a local paint or type style to update its instances. Each component
description names the corresponding Shiny helper. The plugin checks for
an existing kit on the page so a repeated run selects it without duplicating
its contents. Start a new file for a fresh set of styles.

The toolbar, tab bar and sheet use Figma's glass effect. On older hosts
the generator tries background blur. Reading surfaces stay opaque.
Native design tool effects and the browser's backdrop filters can differ.
Check the running app at the target size, over real content, in both modes.

## Exchange colors and dimensions

`tokens-light.json` and `tokens-dark.json` are the base theme packs
in flat Tokens Studio format. Import them separately in Tokens Studio
or read either file with `glass_import_tokens(file = "tokens-light.json")`.
Download a snapshot from the web designer for a customized color or
intensity. The kit is a starting point. Importing a snapshot does not
automatically change local Figma styles.

## Build from source

From the repository root with Node 24, run `npm ci --prefix figma`
and `npm test --prefix figma`. The build reads package styles, runtime
accent functions, original artwork and icons. The test runs both effect
paths in a simulated plugin host. Use a Figma desktop file to check native
rendering. Run `python tools/studio.py` after installing the documentation
test dependencies to package the downloadable zip.

Source and license are available in the [shinyglass repository](https://github.com/ericrayanderson/shinyglass/tree/main/figma).
Copyright Eric Anderson. GPL version 3. This independent kit is for use
with Figma Design and has no affiliation with Figma or Apple.
