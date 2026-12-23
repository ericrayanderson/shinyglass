const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_MOBILE, 'Set RUN_MOBILE=1');
test.use({viewport:{width:390,height:844}, hasTouch:true});
test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:'+(process.env.GLASS_MOBILE_PORT||3953)+'/');
  await expect(page.locator('#visits')).toHaveText('239',{timeout:25000});
});

test('sidebar and appearance have independent touch targets in the phone title',async ({page},info)=>{
  const toggle=page.locator('.collapse-toggle').first();
  const appearance=page.getByRole('button',{name:'Appearance'});
  await expect(page.locator('.sg-phone-nav')).toBeVisible();
  for(const direction of ['ltr','rtl']) {
    await page.evaluate(d=>document.documentElement.dir=d,direction);
    for(const width of [320,390,620]) {
      await page.setViewportSize({width,height:780});
      await expect.poll(()=>page.evaluate(()=>{
        const elements=['.collapse-toggle','.sg-appearance'].map(sel=>document.querySelector(sel));
        const rects=elements.map(el=>el.getBoundingClientRect());
        return rects.every((r,i)=>r.width>=44&&r.height>=44&&r.x>=0&&r.right<=innerWidth&&
          elements[i].contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))&&
          (rects[0].right+6<=rects[1].x||rects[1].right+6<=rects[0].x);
      })).toBe(true);
    }
  }
  await page.evaluate(()=>document.documentElement.dir='ltr');
  await page.setViewportSize({width:390,height:844});
  await appearance.tap();
  const dialog=page.locator('dialog.sg-preferences');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Scene').selectOption('daylight');
  await expect(page.locator('html')).toHaveAttribute('data-sg-phase',/dawn|day|sunset|night/);
  await page.screenshot({path:info.outputPath('phone-appearance.png')});
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await toggle.tap();
  await expect(page.locator('.sg-drawer')).toBeVisible();
});
test('phone sheets preserve Shiny input, focus and live tabs',async ({page},info) => {
  const bar = page.locator('.sg-phone-nav');
  await expect(bar.locator('button')).toHaveCount(3);
  const toggle = page.locator('.collapse-toggle').first();
  await expect(toggle).toBeVisible();
  await page.screenshot({path:info.outputPath('mobile-initial.png')});
  await toggle.tap();
  await expect(page.locator('.sg-drawer')).toBeVisible();
  await expect(page.locator('.sg-drawer-close')).toBeFocused();
  const rect = await page.locator('.sg-drawer').boundingBox();
  expect(rect.y+rect.height).toBeGreaterThan(810);
  expect(rect.width).toBeGreaterThan(344);
  await page.screenshot({path:info.outputPath('mobile-sheet.png')});
  await page.getByLabel('Marsh').check();
  await expect(page.locator('#visits')).toHaveText('141');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sg-drawer')).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await page.locator('#view').tap();
  await expect(bar.getByText('Log')).toHaveAttribute('aria-current','page');
  await expect(page.locator('#log')).toContainText('Marsh');
  await page.screenshot({path:info.outputPath('mobile-table.png')});
  await bar.getByText('About').tap();
  await expect(page.locator('#current')).toHaveText('About Marsh');
  await bar.getByText('Today').tap();
  await expect(page.locator('#visits')).toHaveText('141');
  await expect(page.locator('#path')).toHaveCount(1);
  await page.setViewportSize({width:1120,height:768});
  await expect(bar).toHaveCount(0);
  await expect(page.locator('.navbar-nav')).toBeVisible();
  await expect(page.locator('#visits')).toHaveText('141');
});
test('gesture works on a panel, leaves controls alone and responds to rotation', async ({page}) => {
  await page.evaluate(() => {
    const el = document.querySelector('.trail-swipe');
    for (const [type,x] of [['touchstart',290],['touchend',90]]) {
      const e = new Event(type,{bubbles:true});
      const point = {clientX:x,clientY:310};
      Object.assign(e,{touches:type==='touchend' ? []:[point],changedTouches:[point]});
      el.dispatchEvent(e);
    }
  });
  await expect(page.locator('#log')).toBeVisible();
  await page.setViewportSize({width:320,height:568});
  await expect(page.locator('.sg-phone-nav')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await page.setViewportSize({width:740,height:368});
  await expect(page.locator('.sg-sticky')).toHaveCSS('position','static');
  await page.setViewportSize({width:810,height:1080});
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await page.setViewportSize({width:375,height:812});
  await expect(page.locator('.sg-phone-nav button[aria-current]')).toHaveText('Log');
  await expect(page.locator('.sg-phone-nav')).toHaveCount(1);
});
for (const scheme of ['light','dark']) {
  test('soft scroll edge, icon layout and stationary labels in '+scheme, async ({page},info) => {
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    await page.setViewportSize({width:375,height:620});
    const bar = page.locator('.sg-phone-nav');
    await expect(bar.locator('svg.sg-icon')).toHaveCount(3);
    await bar.getByText('Log').click();
    await expect(page.locator('#log')).toContainText('River');
    await expect(bar.getByText('Log')).toHaveAttribute('aria-current','page');
    await expect.poll(() => bar.evaluate(nav => {
      const pill = nav.querySelector('.sg-phone-selection').getBoundingClientRect();
      const item = nav.querySelector('[aria-current]').getBoundingClientRect();
      return Math.abs(pill.x-item.x) + Math.abs(pill.width-item.width);
    })).toBeLessThan(2);
    const gap = await bar.evaluate(nav => nav.getBoundingClientRect().top -
      document.querySelector('.sg-appearance').getBoundingClientRect().bottom);
    expect(gap).toBeGreaterThanOrEqual(0);
    await expect(page.locator('#log')).toHaveCSS('display','block');
    expect(await page.locator('#log').evaluate(el =>
      el.querySelector('table').offsetWidth / el.clientWidth)).toBeGreaterThan(.88);
    expect(await page.locator('#log').evaluate(el => getComputedStyle(el,'::before').display)).toBe('none');
    await expect(page.locator('.sg-edge-bottom')).toBeVisible();
    await expect(page.locator('.sg-edge-bottom')).toHaveCSS('pointer-events','none');
    await page.evaluate(() => window.scrollTo(0,150));
    await expect(page.locator('.sg-edge-top')).toBeVisible();
    await page.screenshot({path:info.outputPath('soft-edge-'+scheme+'.png')});
    await page.evaluate(() => shinyglass.setScrollEdge(false));
    await expect(page.locator('.sg-scroll-boundary:visible')).toHaveCount(0);
    await page.evaluate(() => shinyglass.setScrollEdge(true));
    await expect(page.locator('.sg-edge-bottom')).toBeVisible();
    await page.evaluate(() => shinyglass.configure({transparency:'reduce'}));
    await expect(page.locator('.sg-scroll-boundary:visible')).toHaveCount(0);
  });
}
