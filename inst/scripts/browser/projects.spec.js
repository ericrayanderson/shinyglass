const {test, expect, chromium} = require('@playwright/test');

test.skip(!process.env.RUN_PROJECTS, 'Set RUN_PROJECTS=1 to launch generated projects');
test.use({viewport: {width: 390, height: 844}, hasTouch: true});
const mobile = [{kind: 'R', port: 4185}, {kind: 'Python', port: 4186}];

for (const {kind, port} of mobile) {
  const url = 'http://127.0.0.1:' + port + '/';

  test(kind + ' mobile template has a working itinerary', async ({page}, info) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await expect(page.locator('#profile')).toContainText('Harbor walk rises from 3 to 16 m');
    expect(await page.locator('.coast').evaluate(el => el.naturalWidth)).toBe(800);
    await page.screenshot({path: info.outputPath('routes.png')});
    await page.getByRole('radio', {name: 'Quarry'}).tap();
    await expect(page.locator('#profile')).toContainText('Quarry loop rises from 8 to 88 m');
    await page.getByRole('button', {name: 'Plan'}).tap();
    await expect(page.locator('#title')).toHaveText('Quarry loop itinerary');
    await expect(page.locator('#duration')).toHaveText(/Total time\s*100\s*min/);
    await page.locator('#breaks').fill('15');
    await expect(page.locator('#duration')).toHaveText(/Total time\s*105\s*min/);
    await page.setViewportSize({width: 320, height: 568});
    await page.screenshot({path: info.outputPath('plan.png')});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });

  test(kind + ' mobile template can install and recover without cached data', async ({browserName}) => {
    test.skip(browserName !== 'chromium', 'Chromium exposes installability checks');
    // Chromium explicitly rejects installation in Playwright's private contexts.
    const context = await chromium.launchPersistentContext('', {
      viewport: {width: 390, height: 844},
      ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chromium'}),
      args: JSON.parse(process.env.CHROME_ARGS || '[]'),
    });
    try {
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      await page.goto(url);
      await expect(page.locator('#summary')).toContainText('Distance');
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      const result = await session.send('Page.getAppManifest');
      expect(result.errors).toEqual([]);
      const manifest = JSON.parse(result.data);
      expect(manifest).toMatchObject({name: 'Day hikes', start_url: './', scope: './', display: 'standalone'});
      expect((await session.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
      await context.setOffline(true);
      const response = await page.reload();
      expect(response.status()).toBe(503);
      expect(response.headers()['cache-control']).toBe('no-store');
      await expect(page).toHaveTitle('Reconnect');
      await context.setOffline(false);
      await page.getByRole('link', {name: 'Try again'}).click();
      await expect(page.locator('#summary')).toContainText('Distance');
      await page.getByRole('radio', {name: 'Ridge'}).click();
      await expect(page.locator('#profile')).toContainText('Pine ridge');
      expect(await page.evaluate(() => caches.keys())).toEqual([]);
    } finally {
      await context.close();
    }
  });
}

test('keep a different existing service worker', async ({page, browserName}) => {
  test.skip(browserName !== 'chromium', 'One platform suffices to test registration policy');
  await page.addInitScript(() => {
    window.registrations = 0;
    navigator.serviceWorker.getRegistration = async () => ({active: {scriptURL: location.origin + '/host.js'}});
    navigator.serviceWorker.register = async () => { window.registrations++; };
  });
  await page.goto('http://127.0.0.1:4185/');
  await expect(page.locator('#summary')).toContainText('Distance');
  expect(await page.evaluate(() => window.registrations)).toBe(0);
});
