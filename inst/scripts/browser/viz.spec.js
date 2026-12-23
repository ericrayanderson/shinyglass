const AxeBuilder=require('@axe-core/playwright').default;
const fs=require('node:fs');
const {PNG}=require('pngjs');
const {test,expect}=require('@playwright/test');
test.skip(!process.env.RUN_VIZ,'Install the R plotting companion and set RUN_VIZ=1');

async function audit(page,info,label){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  await info.attach(label,{body:JSON.stringify(result.violations),contentType:'application/json'});
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}

test('render, select and download a plot with the current session colors',async({page},info)=>{
  test.setTimeout(85000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:4266/');
  const weather=page.locator('#weather img');
  const relation=page.locator('#relation img');
  await expect(weather).toHaveAttribute('alt',/Daily high temperatures/,{timeout:20000});
  await expect(relation).toHaveAttribute('alt',/Ozone readings/,{timeout:20000});
  await expect(page.locator('#nearest')).toContainText('Peak ozone');
  const paper=locator=>locator.evaluate(async img=>{
    await img.decode();
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return Array.from(ctx.getImageData(2,2,1,1).data);
  });
  for(const [mode,pixels] of [['light',[255,255,255]],['dark',[28,28,30]]]){
    await page.emulateMedia({colorScheme:mode,reducedMotion:'reduce'});
    for(const plot of [weather,relation]) {
      await expect.poll(()=>paper(plot),{timeout:12000}).toEqual([...pixels,255]);
    }
    await relation.click();
    await expect(page.locator('#nearest')).toContainText('Selected reading');
    await page.locator('#day').selectOption({index:1});
    await expect(page.locator('#day')).toHaveValue(mode==='light'?'1':'7');
    await expect(page.locator('#nearest')).toHaveText(mode==='light'?
      'Selected reading 41 ppb on May 1':'Selected reading 29 ppb on June 7');
    await audit(page,info,mode);
    await page.screenshot({path:info.outputPath('air-'+mode+'.png')});
    const pending=page.waitForEvent('download');
    await page.locator('#save').click();
    const file=await pending;
    expect(file.suggestedFilename()).toBe('ozone.png');
    const png=PNG.sync.read(fs.readFileSync(await file.path()));
    expect([png.width,png.height]).toEqual([840,540]);
    expect(Array.from(png.data.subarray(0,4))).toEqual([...pixels,255]);
    await page.locator('#month').selectOption(mode==='light'?'6':'7');
    await expect(page.locator('#summary')).toContainText(mode==='light'?'30 days':'31 days');
    await expect(page.locator('#nearest')).toContainText('Peak ozone');
    await expect(page.locator('.shiny-output-error:visible')).toHaveCount(0);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#readings tbody tr')).toHaveCount(31);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await audit(page,info,'phone');
  expect(errors).toEqual([]);
});
