import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { base, ownerPassword } from './localTestServer.js';

test('mobile guest books, desktop owner confirms, guest tracks the confirmed trip', async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    const guest = await browser.newPage({ viewport: { width: 375, height: 812 } });
    const owner = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    for (const page of [guest, owner]) {
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://fonts.**', route => route.abort());
      await page.goto(base);
    }
    await guest.getByRole('button', { name: 'Continue to trip details' }).click();
    await guest.locator('#destination-location').fill('Kolhapur');
    await guest.getByRole('button', { name: 'Continue to contact details' }).click();
    await guest.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await guest.locator('#destination-location').inputValue(), 'Kolhapur');
    await guest.getByRole('button', { name: 'Continue to contact details' }).click();
    await guest.locator('#customer-name').fill('Browser Test Guest');
    await guest.locator('#customer-phone').fill('9000000000');
    await guest.getByRole('button', { name: 'Send Booking Request' }).click();
    const code = await guest.getByRole('dialog').locator('code').innerText();
    assert.ok(code.includes('.'));
    await guest.getByRole('button', { name: 'Done', exact: true }).click();

    await owner.getByRole('button', { name: 'Owner Login' }).click();
    await owner.getByLabel('Admin Password', { exact: true }).fill(ownerPassword);
    await owner.getByRole('button', { name: 'Unlock Dashboard' }).click();
    const saved = owner.waitForResponse(r => r.request().method() === 'PATCH' && r.url().includes('/api/bookings/'));
    await owner.getByLabel('Change status for ' + code.split('.')[0]).selectOption('confirmed');
    assert.equal((await saved).status(), 200);

    await guest.locator('#tracking-code').fill(code);
    await guest.getByRole('button', { name: 'Check booking status' }).click();
    await guest.locator('#tracking [role=status]').filter({ hasText: /confirmed$/ }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
