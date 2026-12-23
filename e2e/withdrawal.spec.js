const { test, expect } = require('@playwright/test');
const { loginAs, SEED_ACCOUNTS } = require('./fixtures');

// The money-out loop the pilot needs (FEAT-075 to FEAT-078): a new Better
// verifies their ID, withdraws, an admin pays it, and the Better is told.
// A fresh Better each run, so reruns never depend on what the last run left.
test('Better verifies ID and withdraws; admin pays; Better gets the notification', async ({ page, browser }) => {
  const phone = `081${String(Date.now()).slice(-8)}`;
  const register = await page.request.post('/api/auth/register/better', {
    data: { fullName: 'Withdraw Tester', phone, pin: '123456', confirmAdult: true },
  });
  expect(register.ok()).toBeTruthy();
  expect((await page.request.post('/api/deposits/demo', { data: { amount: 5000 } })).ok()).toBeTruthy();

  // Unverified: the withdraw page sends them to verify first.
  await page.goto('/better/withdraw');
  await expect(page.getByRole('heading', { name: 'Verify your ID first' })).toBeVisible();
  await page.getByRole('link', { name: 'Verify my ID' }).click();
  await expect(page).toHaveURL(/\/better\/profile#verify-id$/);
  await page.getByLabel('Your BVN (11 digits)').fill('12345678901');
  await page.getByRole('button', { name: 'Verify my ID' }).click();
  await expect(page.getByText('Your ID is verified.')).toBeVisible();

  // An expired access cookie (15 min) must not log them out (FEAT-075).
  const context = page.context();
  const kept = (await context.cookies()).filter((c) => c.name !== 'sb_access');
  await context.clearCookies();
  await context.addCookies(kept);

  await page.goto('/better/withdraw');
  await expect(page.getByText('₦5,000')).toBeVisible();
  await page.getByLabel('Amount (₦)').fill('2000');
  await page.getByLabel('Bank name').fill('GTBank');
  await page.getByLabel('Account number').fill('0123456789');
  await page.getByLabel('Account name').fill('Withdraw Tester');
  await page.getByLabel('Your PIN').fill('123456');
  await page.getByRole('button', { name: 'Request Withdrawal' }).click();
  await expect(page.getByRole('status')).toContainText('Withdrawal requested');
  await expect(page.getByText('Waiting for review')).toBeVisible();

  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await loginAs(admin, SEED_ACCOUNTS.admin);
  await admin.getByRole('link', { name: 'Withdrawals' }).click();
  const card = admin.getByTestId('withdrawal-card').filter({ hasText: phone });
  await expect(card).toContainText('0123456789');
  await card.getByRole('button', { name: 'Pay now' }).click();
  await expect(card).toHaveCount(0);
  await adminContext.close();

  await page.goto('/better');
  await expect(page.getByRole('link', { name: 'Notifications, 1 new' })).toBeVisible();
  await page.getByRole('link', { name: 'Notifications, 1 new' }).click();
  await expect(page.getByRole('heading', { name: 'Withdrawal paid' })).toBeVisible();
});
