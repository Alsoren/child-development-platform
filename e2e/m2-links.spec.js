// M2 – Linking specialists: the parent links and unlinks a registered specialist by email;
// an unlinked specialist can access no data about the child (enforced in the API).
import { test, expect } from '@playwright/test';
import { ACCOUNTS, apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';
import { withApi } from './test-data.js';

// The steps build on each other (link -> use -> unlink -> rejected), so they run in order.
test.describe.configure({ mode: 'serial' });

// The test links "Unlinked Specialist" and unlinks it again, so the other tests keep their data.
async function unlinkIfLinked(request) {
  const childId = await demoChildId(request);
  const list = await apiAs(request, 'parent', `/children/${childId}/specialists`);
  const link = list.body?.specialists?.find((s) => s.email === ACCOUNTS.unlinked);
  if (link) await apiAs(request, 'parent', `/children/${childId}/specialists/${link.specialistId}`, { method: 'DELETE' });
}

test.beforeAll(async ({ playwright }) => withApi(playwright, unlinkIfLinked));
test.afterAll(async ({ playwright }) => withApi(playwright, unlinkIfLinked));

test('the parent sees the specialists who are linked', async ({ page }) => {
  await loginAs(page, 'parent');
  const linked = section(page, 'Linked specialists');
  await expect(linked).toContainText('Demo Teacher');
  await expect(linked).toContainText(ACCOUNTS.specialist);
});

test('an email that is not registered shows an error', async ({ page }) => {
  await loginAs(page, 'parent');
  const linked = section(page, 'Linked specialists');

  await linked.getByLabel('Specialist email').fill('nobody@example.com');
  await linked.getByRole('button', { name: 'Link specialist' }).click();
  await expect(linked.getByRole('alert')).toHaveText('No registered specialist with this email.');
});

test('the parent links a registered specialist by email', async ({ page }) => {
  await loginAs(page, 'parent');
  const linked = section(page, 'Linked specialists');

  await linked.getByLabel('Specialist email').fill(ACCOUNTS.unlinked);
  await linked.getByLabel('Type').selectOption('psychologist');
  await linked.getByRole('button', { name: 'Link specialist' }).click();
  await expect(linked.locator('li', { hasText: 'Unlinked Specialist' })).toContainText('psychologist');

  // The same specialist cannot be linked twice.
  await linked.getByLabel('Specialist email').fill(ACCOUNTS.unlinked);
  await linked.getByRole('button', { name: 'Link specialist' }).click();
  await expect(linked.getByRole('alert')).toHaveText('This specialist is already linked to the child.');
});

test('a linked specialist sees the child and can read its records', async ({ page, request }) => {
  await loginAs(page, 'unlinked');
  await expect(section(page, 'Linked children').getByRole('button', { name: 'Demo Child' })).toBeVisible();

  const childId = await demoChildId(request);
  const res = await apiAs(request, 'unlinked', `/children/${childId}/entries`);
  expect(res.status).toBe(200);
});

test('a specialist cannot link or unlink other specialists', async ({ request }) => {
  const childId = await demoChildId(request);
  const res = await apiAs(request, 'specialist', `/children/${childId}/specialists`, {
    method: 'POST',
    data: { email: ACCOUNTS.unlinked, type: 'coach' },
  });
  expect(res.status).toBe(403);
});

test('the parent unlinks the specialist after a confirmation', async ({ page }) => {
  await loginAs(page, 'parent');
  const linked = section(page, 'Linked specialists');

  page.once('dialog', (dialog) => dialog.accept());
  await linked.getByRole('button', { name: 'Unlink Unlinked Specialist' }).click();
  await expect(linked.locator('li', { hasText: 'Unlinked Specialist' })).toHaveCount(0);
  await expect(linked.locator('li', { hasText: 'Demo Teacher' })).toBeVisible();
});

test('an unlinked specialist gets an error for every request about the child', async ({ page, request }) => {
  const childId = await demoChildId(request);
  for (const path of ['events', 'tasks', 'entries', 'documents', 'stats', 'summary']) {
    const res = await apiAs(request, 'unlinked', `/children/${childId}/${path}`);
    expect(res.status, `GET /children/:id/${path}`).toBe(403);
  }

  await loginAs(page, 'unlinked');
  await expect(page.getByText('No children are linked to you yet.')).toBeVisible();
});
