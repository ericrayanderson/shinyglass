const {adoptionUrl,watchAlias,openStationDialog} = require('./adoption-hosts');
const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_LEGACY,'Install the three dashboard packages and set RUN_LEGACY=1');
const hosts = ['bs3','bs4','shinydashboard','shinydashboardPlus','bs4Dash'];
const dashboard = name => !['bs3','bs4'].includes(name);
const version = name => ['bs4Dash','bs4'].includes(name) ? '4' : '3';

async function visit(page,host,scheme,width) {
  await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
  await page.setViewportSize({width,height:844});
  await page.goto(adoptionUrl(host));
  await expect(page.locator('#heading')).toContainText('July 1973',{timeout:20000});
  await expect(page.locator('#trend img')).toBeVisible({timeout:20000});
  const root=page.locator('html');
  await expect(root).toHaveAttribute('data-sg-bootstrap',version(host));
  await expect(root).toHaveAttribute('data-glass-preset',scheme);
  const deps=await page.locator('script[type="application/html-dependencies"]').first().textContent();
  expect(deps.split(';').filter(d=>d.startsWith('bootstrap['))).toHaveLength(1);
  expect(deps).toContain('bootstrap['+version(host));
  expect(deps).toContain('shinyglass-overlay');
  expect(await root.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(3);
}

for (const host of hosts) {
  test(host+' preserves native controls and modal updates',async({page},info)=>{
    test.setTimeout(65000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const sentAlias=watchAlias(page);
    await visit(page,host,'light',1194);
    const stamp=scheme=>page.screenshot({path:info.outputPath(host+'-'+scheme+'.png')});
    await stamp('light');
    const label=page.locator('#metric-label');
    await expect(label).toBeVisible();
    await expect(label).toHaveCSS('color','rgb(86, 86, 93)');
    await page.locator('#station').fill('Hudson');
    await page.locator('#station').press('Tab');
    await expect(page.locator('#heading')).toContainText('Hudson');
    const alias=await openStationDialog(page);
    const modal=page.locator('.modal-content');
    await expect(modal).toBeVisible();
    await expect(alias).toHaveValue('Hudson');
    await stamp('modal');
    await alias.fill('North');
    await expect(alias).toHaveValue('North');
    await expect.poll(sentAlias).toBe('North');
    await page.locator('#save.shiny-bound-input').click();
    await expect(modal).toHaveCount(0);
    await expect(page.locator('#heading')).toContainText('North');
    if (host==='bs4Dash') {
      const toggle=page.locator('label[for=theme_switch]');
      await toggle.click();
    } else {
      await page.emulateMedia({colorScheme:'dark'});
    }
    await expect(page.locator('html')).toHaveAttribute('data-glass-preset','dark');
    await expect(label).toHaveCSS('color','rgb(184, 184, 192)');
    await stamp('dark');
    expect(errors).toEqual([]);
  });
  if (!dashboard(host)) continue;
  test(host+' keeps its phone toggle and sidebar',async({page},info)=>{
    await visit(page,host,'dark',390);
    const title=page.locator(host==='bs4Dash'?'.sg-dashboard-title':'.main-header .logo');
    const toggle=page.locator('.main-header .sidebar-toggle, .main-header [data-widget=pushmenu]').first();
    await expect(title).toBeInViewport();
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    const delta=await title.evaluate(el=>{
      const toggle=document.querySelector('.main-header .sidebar-toggle, .main-header [data-widget=pushmenu]');
      const mid=node=>{const r=node.getBoundingClientRect();return r.top+r.height/2;};
      return Math.abs(mid(el)-mid(toggle));
    });
    expect(delta).toBeLessThan(9);
    await page.screenshot({path:info.outputPath(host+'-phone.png')});
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('#station')).toBeInViewport({ratio:.99});
    await page.locator('#station').fill('Shore');
    await page.locator('#station').press('Tab');
    await expect(page.locator('#heading')).toContainText('Shore');
    await page.screenshot({path:info.outputPath(host+'-sidebar.png')});
    if (host==='bs4Dash') await page.locator('#sidebar-overlay').click({position:{x:325,y:145}});
    else await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    await expect(page.locator('#station')).not.toBeInViewport();
    await expect(page.locator('#heading')).toBeInViewport();
  });
}
