const {test,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const fs=require('node:fs');

test.skip(!process.env.RUN_DIAGNOSTICS,'Set RUN_DIAGNOSTICS=1 to run installed R and Python apps');
test.setTimeout(100000);
const diagnostics=page=>page.getByRole('dialog',{name:'App diagnostics'});
const inspect=page=>page.getByRole('button',{name:'Inspect app'});
async function openApp(page,port,scheme){
  await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+port+'/?sample=PRIVATE-PATH');
  await expect(page.locator('#echo')).toHaveText('PRIVATE-VALUE',{timeout:26000});
  await inspect(page).click();
  await expect(diagnostics(page)).toBeVisible();
}
async function report(page){
  const file=page.waitForEvent('download');
  await diagnostics(page).getByRole('button',{name:'Save report'}).click();
  const download=await file;
  expect(download.suggestedFilename()).toBe('shinyglass-diagnostics.json');
  const data=fs.readFileSync(await download.path(),'utf8');
  expect(data).not.toMatch(/private|missing_name|unreadable|https?:|006747|example|Fixture/i);
  return JSON.parse(data);
}
for(const [name,port] of [['R',4195],['Python',4196]]){
  test(name+' diagnostics are keyboard accessible and keep app contents private',async({page},info)=>{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await openApp(page,port,'dark');
    const dialog=diagnostics(page);
    await expect(dialog.getByRole('button',{name:'Done'})).toBeFocused();
    await expect(dialog).toContainText('adaptive');
    await expect(dialog).toContainText('compact');
    const first=await report(page);
    expect(first.checks).toBeNull();
    expect(first.timing).toBeNull();
    expect(first.appearance).toMatchObject({design:'adaptive',appearance:'dark',density:'compact',reduceMotion:true});
    await dialog.getByRole('tab',{name:'Appearance'}).focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tab',{name:'Tokens'})).toHaveAttribute('aria-selected','true');
    await dialog.getByRole('searchbox').fill('blur');
    await expect(dialog.getByText('--glass-blur',{exact:true})).toBeVisible();
    await expect(dialog.getByText('--glass-border',{exact:true})).toHaveCount(0);
    await dialog.getByRole('tab',{name:'Checks'}).click();
    await expect(dialog.getByRole('button',{name:/accessible name/}).first()).toBeVisible();
    const audit=await report(page);
    expect(audit.checks.namesToReview).toBeGreaterThan(0);
    expect(audit.checks.lowContrast).toBeGreaterThan(0);
    await dialog.getByRole('button',{name:/accessible name/}).first().click();
    await expect(page.locator('#missing_name')).toBeFocused();
    await inspect(page).click();
    for (const width of [1280,390,320]){
      await page.setViewportSize({width,height:width===320?595:830});
      await expect.poll(()=>dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await expect(dialog.locator('.sg-review-viewport')).toHaveText(width+' × '+(width===320?595:830));
      await expect.poll(()=>dialog.locator('.sg-review-body').evaluate(el=>el.scrollTop)).toBe(0);
      await page.screenshot({path:info.outputPath('inspect-'+width+'.png')});
    }
    const checks=await new AxeBuilder({page}).include('.sg-review')
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(checks.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(inspect(page)).toBeFocused();
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test(name+' measures real interaction then cancels a second sample',async({page})=>{
    await openApp(page,port,'light');
    const dialog=diagnostics(page);
    await dialog.getByRole('tab',{name:'Timing'}).click();
    await dialog.getByRole('button',{name:'Measure frames'}).click();
    await expect(dialog).toHaveCount(0);
    await page.locator('#private_account').fill('PRIVATE-EDIT');
    await expect(page.locator('#echo')).toHaveText('PRIVATE-EDIT');
    const result=page.getByRole('button',{name:'View results'});
    await expect(result).toBeVisible({timeout:9000});
    await result.click();
    await expect(dialog).toContainText('95th percentile');
    const data=await report(page);
    expect(data.timing.duration).toBeGreaterThanOrEqual(3000);
    expect(data.timing.frames).toBeGreaterThan(1);
    expect(data.timing.p95).toBeGreaterThanOrEqual(data.timing.median);
    await dialog.getByRole('button',{name:'Measure frames'}).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.sg-sampling')).toHaveCount(0);
    await inspect(page).click();
    expect((await report(page)).timing).toEqual({aborted:true});
    await page.keyboard.press('Escape');
    await expect(page.locator('#echo')).toHaveText('PRIVATE-EDIT');
  });
}
