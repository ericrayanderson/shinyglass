const { test, expect } = require('@playwright/test');
const path = require('node:path');

async function boot(page) {
  await page.setContent(`<!doctype html><body>
    <div id="lens" class="sg-surface sg-lens" data-sg-material="regular" data-sg-lens="thin"
       style="height:140px;width:240px;border-radius:18px">
      <button id="edit">Edit</button></div>
    <div id="image" class="sg-surface sg-lens" data-sg-material="regular" data-sg-lens="deep"
       style="width:240px;height:96px" data-sg-image="webgl">
      <img alt="" class="sg-environment"/>
      <canvas class="sg-reflection" aria-hidden="true"></canvas>
      <strong>Local image</strong>
    </div>
    <div class="sg-surface sg-lens" data-sg-material="regular" data-sg-lens="deep" id="away"
       style="position:absolute;top:5000px;height:100px;width:300px"></div>
  </body>`);
  await page.addStyleTag({path:path.resolve(__dirname, '../../../python/src/shinyglass/static/glass-rules-light.css')});
  await page.addScriptTag({path:require.resolve('jquery')});
  for (const file of ['shiny-glass','glass-ios27','glass-lens']) {
    await page.addScriptTag({path:path.resolve(__dirname, '../../js/' + file + '.js')});
  }
}

test('use native blur on WebKit and Gecko, observe lens dimensions on Chromium', async ({ page, browserName }) => {
  await boot(page);
  const lens = page.locator('#lens');
  if (browserName !== 'chromium') {
    await expect(page.locator('html')).toHaveAttribute('data-glass-refraction-support','false');
    await expect(lens).not.toHaveClass(/glass-refract/);
    expect(await lens.evaluate(e => getComputedStyle(e).backdropFilter)).toContain('blur(');
    return;
  }
  await expect(lens).toHaveClass(/glass-refract/);
  await expect(page.locator('#away')).not.toHaveClass(/glass-refract/);
  await expect(lens).toHaveAttribute('data-glass-refract-key', /thin/);
  const first = await lens.getAttribute('data-glass-refract-key');
  await lens.evaluate(e => e.style.width='340px');
  await expect(lens).not.toHaveAttribute('data-glass-refract-key', first);
  await lens.evaluate(e => e.dataset.sgLens='crystal');
  await expect(lens).toHaveAttribute('data-glass-refract-key', /crystal/);
  expect(await lens.evaluate(e => getComputedStyle(e).backdropFilter)).toContain('url(');
  expect(await page.locator('#edit').evaluate(e => getComputedStyle(e).filter)).toBe('none');
  await page.evaluate(() => shinyglass.configure({transparency:'reduce'}));
  await expect(lens).not.toHaveClass(/glass-refract/);
  await expect(lens).not.toHaveAttribute('data-glass-refract-key', /.+/);
});

test('optical target has flat interior, symmetric rim and selectable thickness', async ({ page }) => {
  await boot(page);
  const [a,b] = await page.evaluate(async () => {
    const result = [];
    for (const profile of ['thin','deep']) {
      const map = shinyglass._buildDisplacementMap(144,96,20,profile);
      const img = new Image();
      img.src = map.url;
      await img.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width=144; ctx.canvas.height=96;
      ctx.drawImage(img,0,0);
      function x(i,j) {return ctx.getImageData(i,j,1,1).data[0]-128;}
      result.push([x(2,48),x(141,48),x(72,48),x(2,34),map.rimDelta,map.centerDelta]);
    }
    return result;
  });
  for (const [left,right,mid,straight,rim,center] of [a,b]) {
    expect(left).toBeLessThan(0);
    expect(right).toBe(-left);
    expect(straight).toBe(left);
    expect(Math.abs(mid)).toBeLessThanOrEqual(1);
    expect(rim).toBeGreaterThan(3*center);
  }
  expect(b[4]).toBeGreaterThan(a[4]);
});

test('image lighting measures complexity, keeps text independent and honors low power', async ({ page }) => {
  await boot(page);
  const panel = page.locator('#image');
  async function paint(busy) {
    await panel.evaluate((el,busy) => {
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,16,16);
      if (busy) { ctx.fillStyle = '#000'; ctx.fillRect(0,0,8,16); }
      el.querySelector('img').src=c.toDataURL();
    },busy);
  }
  await paint(false);
  await expect(panel).toHaveAttribute('data-sg-complexity','low');
  const plain = await panel.evaluate(el => parseFloat(el.style.getPropertyValue('--sg-image-alpha')));
  await paint(true);
  await expect(panel).toHaveAttribute('data-sg-complexity','high');
  expect(await panel.evaluate(el => parseFloat(el.style.getPropertyValue('--sg-image-alpha')))).toBeLessThan(plain);
  await expect(panel).toHaveAttribute('data-sg-rendered',/^(css|webgl)$/);
  await expect(panel.locator('strong')).toBeVisible();
  expect(await panel.locator('strong').evaluate(el => getComputedStyle(el).filter)).toBe('none');
  const layer = panel.locator('.sg-environment:visible,.sg-reflection:visible');
  await expect(layer).toHaveCount(1);
  if (await panel.getAttribute('data-sg-rendered') === 'webgl') {
    expect(await panel.locator('canvas').evaluate(c => c.getContext('2d').getImageData(10,10,1,1).data[3])).toBe(255);
  }
  await page.evaluate(() => shinyglass.configure({performance:'light'}));
  await expect(layer).toHaveCount(0);
});
