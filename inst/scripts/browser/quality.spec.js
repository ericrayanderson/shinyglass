const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
test.skip(!process.env.RUN_GALLERY, 'Set RUN_GALLERY=1');
const url = 'http://127.0.0.1:3952/';

for (const colorScheme of ['light', 'dark']) {
  test(`accessible gallery in ${colorScheme} mode`, async ({page}, info) => {
    test.setTimeout(90000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto(url);
    await expect(page.locator('#selection')).toContainText('North', {timeout: 20000});
    for (const tab of ['overview','inputs','feedback']) {
      await page.locator('#'+tab).click();
      await expect(page.locator('.sg-stack .tab-pane.active')).toContainText(
        {overview:'Performance', inputs:'Adjust the view', feedback:'Export'}[tab]);
      const results = await new AxeBuilder({page}).withTags([
        'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'
      ]).analyze();
      const path = info.outputPath('axe-' + tab + '.json');
      require('node:fs').writeFileSync(path, JSON.stringify({
        url: results.url, engine: results.testEngine, violations: results.violations,
        incomplete: results.incomplete, passes: results.passes.map(p => p.id)
      }, null, 2));
      await info.attach('axe-'+tab, {path, contentType:'application/json'});
      expect(results.violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
    }
    await page.getByRole('button', { name:'Appearance' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name:'Appearance' })).toBeFocused();
  });
}
test('touch layouts, text scaling, RTL and print', async ({page}) => {
  test.setTimeout(90000);
  await page.goto(url);
  await expect(page.locator('#selection')).toContainText('North', {timeout: 20000});
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width === 768 ? 420 : 850 });
    for (const dir of ['ltr','rtl']) {
      const overflow = await page.evaluate(async dir => {
        document.documentElement.dir = dir;
        document.documentElement.lang = dir === 'rtl' ? 'ar' : 'en';
        document.querySelector('h1').textContent = dir === 'rtl' ? 'مؤشرات المبيعات' : 'Umsatzübersicht – 東京';
        window.shinyglass.configure({size:'larger'});
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        return document.documentElement.scrollWidth - innerWidth;
      },dir);
      expect(overflow, `${width} ${dir}`).toBeLessThanOrEqual(1);
    }
  }
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.sg-appearance')).toBeHidden();
  await expect(page.locator('.card').first()).toHaveCSS('backdrop-filter','none');
});

// Axe flags glass backdrops for human review. Hide ink with text-fill-color,
// preserving layout, borders and currentColor, then sample the actual pixels.
test('text on a rendered surface meets its contrast floor', async ({page}, info) => {
  const {PNG} = require('pngjs');
  const luminance = rgb => rgb.map(n => n / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [.2126,.7152,.0722][i], 0);
  const measurements = [];
  await page.setViewportSize({width:1280,height:1500});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url);
  await expect(page.locator('#selection')).toContainText('North', {timeout:15000});
  for (const mode of ['light','dark']) {
    await page.evaluate(async mode => {
      window.shinyglass.setPreset(mode);
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    },mode);
    const boxes = await page.evaluate(() => {
      const sel = '.sg-metric > span,.sg-metric > strong,.sg-gallery h1,.sg-gallery h3,.sg-feed li,.sg-timeline li,.sg-toolbar .sg-open,.sg-breadcrumbs a,.sg-badge';
      return [...document.querySelectorAll(sel)].flatMap(el => {
        const style = getComputedStyle(el);
        const color = style.color.match(/[\d.]+/g).map(Number);
        const result = [];
        for (const node of el.childNodes) {
          if (node.nodeType !== 3 || !node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) {
            if (!r.width || !r.height) continue;
            result.push({text:node.textContent, color, x:r.x,y:r.y,w:r.width,h:r.height,
              large:parseFloat(style.fontSize) >= (parseInt(style.fontWeight) >= 700 ? 18.67 : 24)});
          }
        }
        return result;
      });
    });
    const css = await page.addStyleTag({content:'.sg-gallery, .sg-gallery * { -webkit-text-fill-color: transparent !important; text-shadow:none !important }'});
    const png = PNG.sync.read(await page.screenshot({fullPage:true, animations:'disabled',scale:'css'}));
    await css.evaluate(el => el.remove());
    expect(boxes.length).toBeGreaterThan(10);
    for (const box of boxes) {
      let min = Infinity;
      for (const u of [.1,.5,.9]) for (const v of [.25,.5,.75]) {
        const idx = 4*(Math.floor(box.y+v*box.h)*png.width+Math.floor(box.x+u*box.w));
        const bg = Array.from(png.data.subarray(idx, idx+3));
        const alpha = box.color[3] ?? 1;
        const ink = bg.map((c,i) => alpha*box.color[i]+(1-alpha)*c);
        const l1=luminance(ink), l2=luminance(bg);
        min=Math.min(min,(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05));
      }
      measurements.push({mode,text:box.text,ratio:min,floor:box.large?3:4.5});
    }
  }
  const path = info.outputPath('contrast.json');
  require('node:fs').writeFileSync(path, JSON.stringify(measurements,null,2));
  expect(measurements.filter(m => !(m.ratio>=m.floor))).toEqual([]);
});
