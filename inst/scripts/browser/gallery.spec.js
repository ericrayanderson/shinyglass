const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_GALLERY, 'Set RUN_GALLERY=1');
test('dashboard controls, keyboard palette and confirmation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:3952/');
  await expect(page.locator('#selection')).toContainText('North Week Revenue');
  await page.locator('input[name="period"][value="Month"]').check();
  await expect(page.locator('#selection')).toContainText('Month');
  await page.getByRole('button', {name:'Pick region'}).click();
  await expect(page.getByRole('dialog', {name:'Region'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('show');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sg-toast')).toContainText('Saved local draft');
  await page.getByRole('button', {name:'Dismiss'}).click();
  await page.locator('#inputs').click();
  await expect(page.locator('#values')).toBeVisible();
  await page.locator('[data-sg-picker]').fill('#2266dd');
  await expect(page.locator('#values')).toContainText('#2266dd');
  await page.locator('#feedback').click();
  // Wait for nav_select and the previously suspended output to settle
  // before WebKit scrolls the trigger into view beside the floating dock.
  await expect(page.locator('#published')).toHaveText('Confirmed 0 times');
  const publish = page.getByRole('button', {name:'Publish',exact:true});
  await publish.evaluate(button=>button.scrollIntoView({block:'center',behavior:'instant'}));
  await publish.click();
  await expect(page.getByRole('dialog', {name:'Publish this report?'})).toBeVisible();
  await page.locator('#confirm').click();
  await expect(page.locator('#published')).toHaveText('Confirmed 1 times');
  expect(errors).toEqual([]);
});
