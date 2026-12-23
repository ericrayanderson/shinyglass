const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_SHINY_TESTS, 'Enable RUN_SHINY_TESTS=1 with R installed');

async function ready(page, variant = 'glass') {
  await page.goto(`http://127.0.0.1:3941/?variant=${variant}`);
  await expect(page.locator('#plot img')).toBeVisible();
  await expect(page.locator('#module-value')).toHaveText('0.25');
  await page.waitForFunction(() => !document.documentElement.classList.contains('shiny-busy'));
}

test('module slider initialization, keyboard input, server updates and dynamic insertion', async ({ page }) => {
  await ready(page);
  const slider = page.locator('#module-intensity');
  await expect(slider).toHaveValue('0.25');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#module-value')).toHaveText('0.26');
  await expect(slider).toHaveAttribute('aria-valuetext', '26% intensity');
  expect(await slider.evaluate(el => getComputedStyle(el.closest('.glass-intensity-slider')).outlineStyle)).toBe('solid');
  await page.getByRole('button', { name: 'Server update', exact: true }).click();
  await expect(slider).toHaveValue('0.8');
  await expect(page.locator('#resolved')).toHaveText('dark');
  await page.getByRole('button', { name: 'Insert slider', exact: true }).click();
  await expect(page.locator('#inserted1')).toHaveValue('0.6');
  await expect(slider).toHaveValue('0.6');
  await expect(page.locator('#inserted1')).toHaveAccessibleName('Liquid Glass intensity');
});

test('preset changes redraw the plot once; intensity does not redraw it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await ready(page);
  await page.waitForTimeout(700);
  const before = Number(await page.locator('#render_count').textContent());
  await page.locator('#module-mode_dark').click();
  await expect(page.locator('#resolved')).toHaveText('dark');
  await expect(page.locator('#render_count')).toHaveText(String(before + 1));
  await page.locator('#module-mode_dark').click();
  await page.locator('#module-intensity').focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(700);
  await expect(page.locator('#render_count')).toHaveText(String(before + 1));
});

test('actual new-session WebSocket reconnect preserves controls and server communication', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => {
    window.reconnections = 0;
    $(document).on('shiny:connected.test', () => { window.reconnections++; });
    Shiny.shinyapp.$socket.close();
  });
  await expect.poll(() => page.evaluate(() => window.reconnections), { timeout: 20000 }).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Server update', exact: true }).click();
  await expect(page.locator('#module-intensity')).toHaveValue('0.8');
  await expect(page.locator('#resolved')).toHaveText('dark');
});

test('ambient motion opt-out and OS preferences update live', async ({ page }) => {
  await ready(page, 'static');
  expect(await page.locator('.card').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await ready(page, 'glass');
  await page.mouse.move(0, 0);
  // iOS 27 specular is static. Drift runs only with data-glass-specular-drift.
  expect(await page.locator('.card').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  expect(await page.locator('.card').first().evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('linear-gradient');
  await expect(page.locator('html')).toHaveAttribute('data-glass-refraction', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-glass-floating-sidebar', 'false');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('.card').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  const cdp = await page.context().newCDPSession(page);
  const fill = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--glass-bg'));
  const original = await fill();
  await cdp.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' },
    { name: 'prefers-reduced-transparency', value: 'reduce' }
  ] });
  await expect.poll(fill).not.toBe(original);
  await expect(page.locator('#module-intensity')).toHaveValue('0.25');
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });
  await expect.poll(fill).toBe(original);
});

test('adopted dashboard keeps bindings, appearance preferences and focus', async ({ page }) => {
  test.skip(!process.env.RUN_SHINY_TESTS);
  await page.goto('http://127.0.0.1:3941/?variant=adopt');
  await expect(page.locator('#region_echo')).toHaveText('South');
  await page.locator('#region').fill('West');
  await expect(page.locator('#region_echo')).toHaveText('West');
  const trigger = page.getByRole('button', { name: 'Appearance', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Appearance' });
  await expect(page.locator('html')).toHaveAttribute('data-glass-design', 'adaptive');
  await expect(page.locator('.card').first()).toHaveCSS('backdrop-filter', 'none');
  await trigger.click();
  await expect(dialog.getByLabel('Accent')).toHaveValue('#006747');
  await dialog.getByRole('combobox', { name: 'Mode', exact: true }).selectOption('dark');
  await dialog.getByLabel('Design').selectOption('minimal');
  await dialog.getByLabel('Contrast').selectOption('more');
  await dialog.getByLabel('Transparency').selectOption('reduce');
  await expect(page.locator('html')).toHaveAttribute('data-glass-reduced-transparency', 'reduce');
  await expect(page.locator('html')).toHaveAttribute('data-glass-contrast', 'more');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.locator('#region_echo')).toHaveText('West');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('shinyglass:/') || '{}').preset === 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-glass-design', 'minimal');
  await expect(page.locator('html')).toHaveAttribute('data-glass-reduced-transparency', 'reduce');
});
