const {test,expect} = require('@playwright/test');
test.skip(!process.env.RUN_PYTHON,'Set RUN_PYTHON=1 and install shinyglass in the active environment');
test('real Python sessions deliver one update per action without sharing state',async({browser})=>{
  const a=await browser.newPage({colorScheme:'light'});
  const b=await browser.newPage({colorScheme:'light'});
  const errors=[];
  try {
    for (const page of [a,b]) {
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{
        if (r.url().includes('shinyglass') && !r.ok()) errors.push(r.url());
      });
      await page.goto('http://127.0.0.1:3960/');
      await expect(page.locator('#summary')).toHaveText('North logged 0 night shifts',{timeout:20000});
      await expect(page.locator('html')).toHaveAttribute('data-glass-primary','#006747');
      await expect(page.locator('#night')).toHaveCSS('background-color','rgb(0, 103, 71)');
      await page.evaluate(()=>{
        window.primaryChanges=[];
        document.documentElement.addEventListener('shinyglass:primary',e=>window.primaryChanges.push(e.detail.primary));
      });
    }
    const html=a.locator('html');
    await a.locator('#station').fill('West');
    await a.locator('#night').click();
    await expect(a.locator('#summary')).toHaveText('West logged 1 night shifts');
    await expect(html).toHaveAttribute('data-glass-preset','dark');
    await expect(html).toHaveAttribute('data-glass-primary','#b4eead');
    await expect(html).toHaveAttribute('data-glass-density','compact');
    await expect(html).toHaveAttribute('data-sg-light','true');
    expect(await a.evaluate(()=>window.shinyglass.getIntensity())).toBe(.85);
    expect(await a.evaluate(()=>document.documentElement.style.getPropertyValue('--glass-radius'))).toBe('28px');
    await expect(b.locator('#summary')).toHaveText('North logged 0 night shifts');
    await expect(b.locator('html')).toHaveAttribute('data-glass-preset','light');
    await expect(b.locator('html')).toHaveAttribute('data-glass-density','auto');
    await a.locator('#day').click();
    await expect(html).toHaveAttribute('data-glass-preset','light');
    await expect(html).toHaveAttribute('data-glass-primary','#b4eead');
    expect(await a.evaluate(()=>window.primaryChanges)).toEqual(['#b4eead']);
    expect(await b.evaluate(()=>window.primaryChanges)).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([a.close(),b.close()]);
  }
});
