const {test,expect} = require('@playwright/test');

test.skip(!process.env.RUN_PREVIEW,'Set RUN_PREVIEW=1 to run locally installed packages');
test.use({viewport:{width:390,height:844},hasTouch:true});
for(const [language,port] of [['R',4264],['Python',4265],['R split app',4267]]) {
  test(language+' preview preserves helpers, files, navigation and reactivity',async({page})=>{
    const url='http://127.0.0.1:'+port+'/';
    await page.goto(url);
    await expect(page.getByText('Waterfront',{exact:true}).first()).toBeVisible();
    const output=page.locator('#where');
    await expect(output).toHaveText('Pier',{timeout:20000});
    await expect(output).toHaveCSS('--preview-ready','loaded');
    await page.getByRole('button',{name:'Next stop'}).tap();
    await expect(output).toHaveText('Market');
    const tabs=page.locator('.sg-phone-nav');
    await tabs.getByRole('button',{name:'Plan'}).tap();
    await expect(page.getByText('Three stops')).toBeVisible();
    await tabs.getByRole('button',{name:'Run'}).tap();
    await expect(output).toHaveText('Market');
    for (const file of ['app.R','app.py','title.txt','ui.R','server.R','global.R','R/journey.R']) {
      expect((await page.request.get(url+file)).status()).toBe(404);
    }
  });
}
