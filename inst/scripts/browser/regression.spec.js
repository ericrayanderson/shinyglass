const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_GALLERY, 'Set RUN_GALLERY=1');
const url = 'http://127.0.0.1:3952/';

for (const width of [390, 1280]) {
  for (const colorScheme of ['light', 'dark']) {
    test(`gallery pixels ${width} ${colorScheme}`, async ({page, browserName}, info) => {
      test.skip(browserName !== 'chromium', 'Chromium reference images');
      test.setTimeout(90000);
      await page.setViewportSize({width, height: 850});
      await page.emulateMedia({colorScheme, reducedMotion: 'reduce'});
      await page.goto(url);
      await expect(page.locator('#selection')).toContainText('North', {timeout: 15000});
      await page.evaluate(() => document.fonts.ready);
      const path = info.outputPath('gallery.png');
      await page.screenshot({path, fullPage:true, animations:'disabled'});
      await info.attach('gallery', {path, contentType:'image/png'});
      await page.addStyleTag({content:'.sg-appearance,.sg-dock {visibility:hidden}'});
      // Crop to a deterministic material boundary. The full browser capture
      // above includes native form widgets, which vary across host systems.
      await expect(page.locator('.sg-metrics')).toHaveScreenshot(`metrics-${width}-${colorScheme}.png`,
        {animations:'disabled', maxDiffPixelRatio:0.025, threshold:0.25});
    });
  }
}

test('120 cards, 1000 table rows and repeated removals stay bounded', async ({page, browserName}, info) => {
  test.skip(browserName !== 'chromium', 'CDP heap measurements');
  test.setTimeout(180000);
  await page.goto(url);
  await expect(page.locator('#selection')).toContainText('North', {timeout:15000});
  const cdp = await page.context().newCDPSession(page);
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize} = await cdp.send('Runtime.getHeapUsage');
    const {nodes, jsEventListeners} = await cdp.send('Memory.getDOMCounters');
    return {usedSize, nodes, jsEventListeners};
  };
  const before = await sample();
  const runs = await page.evaluate(async n => {
    const host = document.createElement('section');
    document.body.prepend(host);
    const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const data = [];
    for (let round = 0; round < n; round++) {
      const start = performance.now();
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px';
      for (let i=0;i<120;i++) {
        const card = document.createElement('article');
        card.className = 'card';
        card.textContent = 'Series ' + i;
        grid.append(card);
      }
      const table = document.createElement('table');
      table.className = 'table';
      const body = table.createTBody();
      for (let i=0;i<1000;i++) {
        const row = body.insertRow();
        row.insertCell().textContent = String(i);
        row.insertCell().textContent = String(i * (round + 1));
      }
      host.append(grid, table);
      await nextPaint();
      const render = performance.now() - start;
      const lenses = document.querySelectorAll('.glass-refract').length;
      for (const node of grid.children) node.textContent += ' updated';
      await nextPaint();
      const update = performance.now() - start - render;
      host.replaceChildren();
      await nextPaint();
      data.push({render, update, lenses});
    }
    host.remove();
    return data;
  },Number(process.env.GLASS_STRESS_ROUNDS || 10));
  await page.waitForFunction(() => !document.querySelector('.shiny-busy'));
  const after = await sample();
  const path = info.outputPath('stress.json');
  require('node:fs').writeFileSync(path, JSON.stringify({before,after,runs},null,2));
  await info.attach('stress', {path,contentType:'application/json'});
  expect(Math.max(...runs.map(row => row.lenses))).toBeLessThanOrEqual(8);
  expect(after.usedSize - before.usedSize).toBeLessThan(16 * 1024 * 1024);
  expect(after.jsEventListeners - before.jsEventListeners).toBeLessThan(100);
  const times = runs.map(row => row.update).sort((x,y) => x-y);
  expect(times[Math.floor(times.length/2)]).toBeLessThan(1500);
});
