// M5 – Specialist entries: a linked specialist adds dated observations, edited entries are
// marked "edited", the parent can read them, the child cannot see them.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';

// The steps build on each other (add -> edit -> read), so they run in order.
test.describe.configure({ mode: 'serial' });

const stamp = Date.now();
const ORIGINAL = `E2E observation ${stamp}: joined the group activity.`;
const CHANGED = `E2E observation ${stamp}: joined the group activity and shared materials.`;

test('a linked specialist adds a dated observation', async ({ page }) => {
  await loginAs(page, 'specialist');
  const entries = section(page, 'Entries');

  await entries.getByLabel('Observation', { exact: true }).fill(ORIGINAL);
  await entries.getByRole('button', { name: 'Add entry' }).click();

  const item = entries.locator('li', { hasText: ORIGINAL });
  await expect(item).toBeVisible();
  await expect(item).toContainText('Demo Teacher');
  await expect(item.getByText('edited', { exact: true })).toHaveCount(0);
});

test('editing an entry marks it as "edited"', async ({ page }) => {
  await loginAs(page, 'specialist');
  const entries = section(page, 'Entries');

  await entries.locator('li', { hasText: ORIGINAL }).getByRole('button', { name: 'Edit' }).click();
  await entries.getByLabel('Edit observation').fill(CHANGED);
  await entries.getByRole('button', { name: 'Save' }).click();

  const item = entries.locator('li', { hasText: CHANGED });
  await expect(item).toBeVisible();
  await expect(item.getByText('edited', { exact: true })).toBeVisible();
  await expect(entries.locator('li', { hasText: ORIGINAL })).toHaveCount(0);
});

test('the parent can read the entry but cannot add or edit', async ({ page }) => {
  await loginAs(page, 'parent');
  const entries = section(page, 'Specialist entries');

  const item = entries.locator('li', { hasText: CHANGED });
  await expect(item).toBeVisible();
  await expect(item.getByText('edited', { exact: true })).toBeVisible();
  await expect(entries.getByRole('button', { name: 'Add entry' })).toHaveCount(0);
  await expect(entries.getByRole('button', { name: 'Edit' })).toHaveCount(0);
});

test('the child cannot see entries, in the page or in the API', async ({ page, request }) => {
  await loginAs(page, 'child');
  await expect(page.getByRole('heading', { name: 'Entries', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Specialist entries', exact: true })).toHaveCount(0);
  await expect(page.getByText(CHANGED)).toHaveCount(0);

  const childId = await demoChildId(request);
  const res = await apiAs(request, 'child', `/children/${childId}/entries`);
  expect(res.status).toBe(403);
});

test('a specialist who is not linked cannot read or add entries', async ({ request }) => {
  const childId = await demoChildId(request);

  const read = await apiAs(request, 'unlinked', `/children/${childId}/entries`);
  expect(read.status).toBe(403);

  const add = await apiAs(request, 'unlinked', `/children/${childId}/entries`, {
    method: 'POST',
    data: { entryDate: '2026-12-01', text: 'should not be saved' },
  });
  expect(add.status).toBe(403);
});
