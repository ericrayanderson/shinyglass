const {test,expect} = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
test.skip(!process.env.RUN_REPORT, 'Requires a generated dashboard');

test('public results show the recorded audits and local images', async({page},info)=>{
  test.setTimeout(75000);
  page.setDefaultTimeout(7000);
  const base='http://127.0.0.1:3999/';
  const {audits,revision}=await (await page.request.get(base+'evidence.json')).json();
  expect(audits.length).toBe(57);
  const remote=[];
  page.on('request',request=>{
    if (!request.url().startsWith(base)) remote.push(request.url());
  });
  for (const [width,colorScheme] of [[1200,'light'],[390,'dark'],[320,'light']]) {
    await page.setViewportSize({width,height:850});
    await page.emulateMedia({colorScheme});
    await page.goto(base);
    await expect(page.getByRole('link',{name:'Commit '+revision.slice(0,8)})).toBeVisible();
    const visible=page.locator('#audits tbody tr:visible');
    await expect(visible).toHaveCount(audits.length);
    await page.getByRole('combobox',{name:'Browser',exact:true}).selectOption('firefox');
    await expect(visible).toHaveCount(audits.filter(r=>r.browser==='firefox').length);
    await page.getByRole('checkbox').focus();
    await page.keyboard.press('Space');
    const manual=audits.filter(r=>r.browser==='firefox'&&r.review.length).length;
    await expect(visible).toHaveCount(manual);
    await expect(page.locator('#count')).toHaveText(manual+' of 57 audits');
    const next=colorScheme==='light'?'dark':'light';
    await page.getByRole('combobox',{name:'Appearance',exact:true}).selectOption(next);
    const photo=page.locator('.screens img').first();
    await expect(photo).toHaveAttribute('src','gallery-1280-'+next+'.png');
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBe(1280);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:info.outputPath('report-'+width+'.png')});
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(axe.violations.map(x=>x.id)).toEqual([]);
  }
  expect(remote).toEqual([]);
});
