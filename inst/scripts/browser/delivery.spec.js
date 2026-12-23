const {adoptionUrl} = require('./adoption-hosts');
const {test,expect} = require('@playwright/test');
const {gzipSync} = require('node:zlib');
const fs = require('node:fs');
test.skip(!process.env.RUN_ADOPTION,'Set RUN_ADOPTION=1 for real htmlDependency downloads');
test('a native app gets one compact copy of each core script',async({page},info)=>{
  const scripts = [];
  page.on('response', response => {
    if (response.request().resourceType()==='script' && response.url().includes('/shinyglass')) {
      scripts.push(response);
    }
  });
  await page.goto(adoptionUrl('bslib'));
  await expect(page.locator('#heading')).toContainText('1973',{timeout:20000});
  const sizes = [];
  for (const response of scripts) {
    const src = new URL(response.url()).pathname.split('/').pop();
    const buffer = await response.body();
    sizes.push({src,bytes:buffer.length,gzip:gzipSync(buffer).length});
  }
  fs.writeFileSync(info.outputPath('delivery.json'),JSON.stringify(sizes,null,2));
  expect(sizes.map(s=>s.src).sort()).toEqual(['glass-ios27.js','glass-mobile.js','shiny-glass.js']);
  expect(sizes.reduce((n,s)=>n+s.bytes,0)).toBeLessThan(110000);
  expect(sizes.reduce((n,s)=>n+s.gzip,0)).toBeLessThan(35000);
  expect(await page.evaluate(()=>typeof window.shinyglass.setRefraction)).toBe('function');
});
test('two distant lenses share one renderer on approach',async({page})=>{
  const requests = [];
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{ if(r.url().includes('/shinyglass-lens-')) requests.push(r.url().split('/').pop()); });
  await page.route('**/delivery-img.svg',r=>r.fulfill({contentType:'image/svg+xml',
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" fill="#67bfd9"/></svg>'}));
  await page.goto(adoptionUrl('delivery'));
  await expect(page.locator('#heading')).toContainText('1973',{timeout:20000});
  expect(requests).toEqual(['glass-lens.js']);
  await page.evaluate(()=>window.shinyglass.configure({performance:'full'}));
  await page.locator('#pin').scrollIntoViewIfNeeded();
  await expect.poll(()=>requests.length).toBe(2);
  await expect.poll(()=>page.evaluate(()=>!!window.__shinyglassLenses)).toBe(true);
  await expect.poll(()=>page.locator('.sg-lens').evaluateAll(els=>
    els.filter(el=>!!el.style.getPropertyValue('--sg-image-alpha')).length)).toBe(2);
  await page.locator('#inspect').click();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('#pin').scrollIntoViewIfNeeded();
  expect(requests).toEqual(['glass-lens.js','render.js']);
  expect(errors).toEqual([]);
});
