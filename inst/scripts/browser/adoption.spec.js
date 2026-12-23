const { test, expect } = require('@playwright/test');

test.skip(!process.env.RUN_ADOPTION, 'Set RUN_ADOPTION=1');
test.use({hasTouch:true});
const url = 'http://127.0.0.1:3955/';
const errors = new WeakMap();
test.beforeEach(async ({page})=>{
  const problems = [];
  errors.set(page,problems);
  page.on('pageerror',e=>problems.push(e.message));
});
test.afterEach(async ({page})=>{
  expect(errors.get(page)).toEqual([]);
});
async function open(page,host,width=390) {
  await page.setViewportSize({width,height:844});
  await page.goto(url+'?host='+host);
  await expect(page.locator('#heading')).toContainText('July 1973',{timeout:20000});
  await expect(page.locator('#trend img')).toHaveJSProperty('complete',true);
  await expect(page.locator('html')).toHaveAttribute('data-glass-design','adaptive');
  expect(await page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(3);
}

for (const host of ['bslib','navbar']) {
  test(host+' needs no glass UI widgets for phone tabs or input bindings',async({page},info)=>{
    await open(page,host);
    const bar=page.locator('.sg-phone-nav');
    await expect(bar.locator('button')).toHaveCount(3);
    await expect(bar.getByText('Overview')).toHaveAttribute('aria-current','page');
    await expect(bar.locator('button > i')).toHaveCount(3);
    const kpi=page.locator('.value-box-value');
    expect(await kpi.first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(17);
    const ys=await kpi.evaluateAll(items=>items.map(el=>el.getBoundingClientRect().top));
    expect(Math.max(...ys)-Math.min(...ys)).toBeLessThan(1);
    expect(await page.locator('.card').first().evaluate(el=>getComputedStyle(el).backdropFilter)).toBe('none');
    await page.screenshot({path:info.outputPath('native-'+host+'-phone.png')});
    await bar.getByText('Readings').tap();
    await expect(page.locator('#all tbody tr')).toHaveCount(31);
    await page.setViewportSize({width:1150,height:800});
    await expect(bar).toHaveCount(0);
    const nav=page.locator('.navbar-nav');
    await expect(nav).toBeVisible();
    expect((await nav.boundingBox()).width).toBeLessThan(810);
    await nav.getByText('Overview').click();
    await expect(page.locator('#mean')).toBeVisible();
    await page.screenshot({path:info.outputPath('native-'+host+'-desktop.png')});
  });
}

test('a standard sidebar opens and closes from the title row',async ({page},info)=>{
  await open(page,'bslib');
  const toggle=page.locator('.collapse-toggle');
  expect((await toggle.boundingBox()).y).toBeLessThan(35);
  await toggle.tap();
  await expect(page.locator('.sg-drawer-close')).toBeFocused();
  await page.screenshot({path:info.outputPath('native-sheet.png')});
  await page.locator('#station').fill('Airport');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#heading')).toContainText('Airport');
  await page.setViewportSize({width:320,height:600});
  await expect(page.locator('#heading')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:info.outputPath('native-compact.png')});
});

test('fluidPage keeps its Shiny and Bootstrap controls',async ({page},info)=>{
  await open(page,'shiny',1150);
  await expect(page.locator('#rows tbody tr')).toHaveCount(5);
  await page.getByText('First half',{exact:true}).click();
  await expect(page.locator('#rows tbody tr').last().locator('td').first()).toHaveText('15');
  await page.locator('#detail').click();
  await expect(page.locator('#alias')).toBeVisible();
  await page.locator('#alias').fill('Brooklyn');
  await page.locator('#save').click();
  await expect(page.locator('#heading')).toContainText('Brooklyn');
  await page.screenshot({path:info.outputPath('native-shiny.png')});
});
