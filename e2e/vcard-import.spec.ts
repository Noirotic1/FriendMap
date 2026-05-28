import { test, expect } from '@playwright/test';
import path from 'node:path';

test('imports a vcard and shows count', async ({ page }) => {
  await page.goto('/');
  await page.click('button[aria-label="open menu"]');
  await page.click('text=⚙ Settings');
  await page.setInputFiles('input[type=file][accept=".vcf,text/vcard"]', path.resolve('tests/fixtures/contacts.vcf'));
  await expect(page.locator('text=Imported 3 contacts')).toBeVisible();
});
