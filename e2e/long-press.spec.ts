import { test, expect } from '@playwright/test';

test('long-press drops a pin and opens the sheet', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('.map');
  const box = await map.boundingBox();
  if (!box) throw new Error('no map');
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.click('.pin-marker', { force: true });
  await expect(page.locator('text=Edit')).toBeVisible();
});
