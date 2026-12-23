const {adoptionUrl} = require('./adoption-hosts');
const { test, expect } = require('@playwright/test');

test.skip(!process.env.RUN_ADOPTION, 'Set RUN_ADOPTION=1');
test.use({hasTouch:true});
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
  await page.goto(adoptionUrl(host));
  await expect(page.locator('#heading')).toContainText('July 1973',{timeout:20000});
  // A completed but failed image also reports complete. Wait for the
  // first decoded plot with the same startup allowance as the other outputs.
  await expect.poll(()=>page.locator('#trend img').evaluateAll(images=>
    images.some(img=>img.complete && img.naturalWidth>0)),{timeout:20000}).toBe(true);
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
  await page.getByRole('radio',{name:'First half'}).check();
  await expect(page.locator('#rows tbody tr').last().locator('td').first()).toHaveText('15');
  await page.locator('#detail').click();
  await expect(page.locator('#alias')).toBeVisible();
  await page.locator('#alias').fill('Brooklyn');
  await page.locator('#save').click();
  await expect(page.locator('#heading')).toContainText('Brooklyn');
  await page.screenshot({path:info.outputPath('native-shiny.png')});
});

for (const scheme of ['light','dark']) {
  test('native controls retain bindings, gestures and focus in '+scheme,async({page},info)=>{
    await page.emulateMedia({colorScheme:scheme});
    await open(page,'bslib',1194);
    const sw=page.getByRole('checkbox',{name:'Show average'});
    await expect(sw).toBeChecked();
    await sw.focus();
    await page.keyboard.press('Space');
    await expect(sw).not.toBeChecked();
    await page.getByText('Show average',{exact:true}).click();
    await expect(sw).toBeChecked();
    expect((await sw.boundingBox()).width).toBeGreaterThan(40);
    const first=page.getByRole('radio',{name:'Full month'});
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio',{name:'First half'})).toBeChecked();
    await expect(page.locator('#total')).toHaveText('15');
    await page.locator('.selectize-input').first().click();
    const option=page.locator('.selectize-dropdown .option[data-value="Wind"]');
    await expect(option).toBeVisible();
    await page.screenshot({path:info.outputPath('menu-'+scheme+'.png')});
    await option.click();
    await expect(page.locator('#mean')).toContainText('mph');
    const knob=page.locator('.irs-handle').first();
    const pos=await knob.boundingBox();
    await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);
    await page.mouse.down();
    await page.mouse.move(pos.x+75,pos.y+pos.height/2,{steps:12});
    await page.mouse.up();
    await expect(page.locator('#heading')).not.toContainText('July');
    await page.locator('#detail').click();
    await expect(page.locator('#alias')).toBeVisible();
    await page.screenshot({path:info.outputPath('dialog-'+scheme+'.png')});
    await page.locator('#save').click();
    await expect(page.locator('#alias')).toHaveCount(0);
    await page.locator('#refresh').click();
    await expect(page.locator('.shiny-notification')).toContainText('Readings updated');
  });
}

test('short navigation stays directly accessible on a tablet in portrait',async({page},info)=>{
  await open(page,'bslib',810);
  const tab=page.locator('.navbar-nav').getByText('Readings');
  await expect(tab).toBeVisible();
  await expect(page.locator('.navbar-toggle')).toBeHidden();
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('tablet-portrait.png')});
  await tab.click();
  await expect(page.locator('#all')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('.sg-phone-nav').getByText('Readings')).toHaveAttribute('aria-current','page');
  await page.setViewportSize({width:768,height:1024});
  await expect(tab).toBeVisible();
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await expect(page.locator('#all')).toBeVisible();
});
