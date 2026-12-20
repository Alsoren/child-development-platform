// M8 – Role-based AI summary: a summary of the week's records for the parent and for the
// specialist, labelled "AI-generated" and linked to its source records. The tests run with the
// mock provider (AI_PROVIDER=mock); the child never gets a summary.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';
import { isoDate } from './test-data.js';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now();

// The summary needs records to be based on: a task due today is always in the current week.
test.beforeAll(async ({ playwright }) => {
  const request = await playwright.request.newContext({ baseURL: 'http://localhost:5173' });
  try {
    const childId = await demoChildId(request);
    await apiAs(request, 'parent', `/children/${childId}/tasks`, {
      method: 'POST',
      data: { title: `E2E summary task ${stamp}`, developmentArea: 'Emotional', dueDate: isoDate(0) },
    });
  } finally {
    await request.dispose();
  }
});

for (const who of ['parent', 'specialist']) {
  test(`the ${who} generates a summary with the label, the sources and the feedback buttons`, async ({ page }) => {
    await loginAs(page, who);
    const card = section(page, 'AI summary');

    await card.getByRole('button', { name: /^Generate/ }).click();
    await expect(card.getByText('AI-generated', { exact: true })).toBeVisible();
    await expect(card.getByText('Sample answer (mock mode)')).toBeVisible();
    await expect(card.getByText('This is a suggestion, not a decision.', { exact: false })).toBeVisible();

    // The records the summary is based on are listed as links.
    await expect(card.getByText('Based on:')).toBeVisible();
    await expect(card.getByRole('link').first()).toBeVisible();

    // Feedback: helpful or incorrect.
    const helpful = card.getByRole('button', { name: 'Helpful' });
    const incorrect = card.getByRole('button', { name: 'Incorrect' });
    await helpful.click();
    await expect(helpful).toHaveAttribute('aria-pressed', 'true');
    await incorrect.click();
    await expect(incorrect).toHaveAttribute('aria-pressed', 'true');
    await expect(helpful).toHaveAttribute('aria-pressed', 'false');
  });
}

test('the summary is saved and shown again after a reload', async ({ page }) => {
  await loginAs(page, 'parent');
  const card = section(page, 'AI summary');
  await expect(card.getByText('AI-generated', { exact: true })).toBeVisible();
  await expect(card.getByText('No summary for this week yet.')).toHaveCount(0);
});

test('the API labels the summary and lists its sources', async ({ request }) => {
  const childId = await demoChildId(request);
  const res = await apiAs(request, 'parent', `/children/${childId}/summary`, { method: 'POST' });
  expect(res.status).toBe(201);
  expect(res.body.summary.text).toBeTruthy();
  expect(res.body.summary.sources.length).toBeGreaterThan(0);
  expect(res.body.summary.sources[0]).toHaveProperty('type');
});

test('the child gets no summary, in the page or in the API', async ({ page, request }) => {
  await loginAs(page, 'child');
  await expect(page.getByRole('heading', { name: 'AI summary', exact: true })).toHaveCount(0);

  const childId = await demoChildId(request);
  expect((await apiAs(request, 'child', `/children/${childId}/summary`)).status).toBe(403);
  expect((await apiAs(request, 'child', `/children/${childId}/summary`, { method: 'POST' })).status).toBe(403);
});

test('a specialist who is not linked gets no summary', async ({ request }) => {
  const childId = await demoChildId(request);
  expect((await apiAs(request, 'unlinked', `/children/${childId}/summary`)).status).toBe(403);
  expect((await apiAs(request, 'unlinked', `/children/${childId}/summary`, { method: 'POST' })).status).toBe(403);
});
