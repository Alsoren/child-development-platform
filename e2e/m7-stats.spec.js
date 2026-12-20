// M7 – Weekly statistics: the task completion rate of a selected week, in total and by
// development area. Only the parent and linked specialists can read it.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';
import { isoDate } from './test-data.js';

test.describe.configure({ mode: 'serial' });

// A week of its own (2 to 41 weeks ahead, chosen per run), so the numbers are exact
// whatever other tests did to the current week.
const stamp = Date.now();
const EMPTY_WEEK_DAY = isoDate(7 * (2 + (stamp % 40)));
const WEEK_DAY = isoDate(7 * (44 + (stamp % 40)));

test('the rate is computed in total and by development area for a selected week', async ({ request }) => {
  const childId = await demoChildId(request);

  const empty = await apiAs(request, 'parent', `/children/${childId}/stats?week=${EMPTY_WEEK_DAY}`);
  expect(empty.status).toBe(200);
  expect(empty.body.total).toBe(0);
  expect(empty.body.rate).toBeNull();

  const make = async (area) => {
    const res = await apiAs(request, 'parent', `/children/${childId}/tasks`, {
      method: 'POST',
      data: { title: `E2E stats ${area} ${stamp}`, developmentArea: area, dueDate: WEEK_DAY },
    });
    expect(res.status).toBe(201);
    return res.body.task.id;
  };
  const languageTask = await make('Language');
  await make('Motor');

  const done = await apiAs(request, 'child', `/children/${childId}/tasks/${languageTask}/complete`, { method: 'POST' });
  expect(done.status).toBe(200);

  const stats = await apiAs(request, 'parent', `/children/${childId}/stats?week=${WEEK_DAY}`);
  expect(stats.status).toBe(200);
  expect(stats.body).toMatchObject({ total: 2, done: 1, rate: 50 });
  const byArea = Object.fromEntries(stats.body.byArea.map((a) => [a.area, a]));
  expect(byArea.Language).toMatchObject({ total: 1, done: 1, rate: 100 });
  expect(byArea.Motor).toMatchObject({ total: 1, done: 0, rate: 0 });
});

for (const who of ['parent', 'specialist']) {
  test(`the ${who} sees the completion rate of the week on the dashboard`, async ({ page, request }) => {
    // At least one task due today, so the current week always has a rate.
    const childId = await demoChildId(request);
    await apiAs(request, 'parent', `/children/${childId}/tasks`, {
      method: 'POST',
      data: { title: `E2E stats today ${who} ${stamp}`, developmentArea: 'Cognitive', dueDate: isoDate(0) },
    });

    await loginAs(page, who);
    const stats = section(page, 'Weekly statistics');
    await expect(stats.getByText('of tasks done')).toBeVisible();

    // The percentage, the counts and the progress bar tell the same story.
    const text = (await stats.innerText()).replace(/\s+/g, ' ');
    const [, rate, done, total] = text.match(/(\d+)%\s*of tasks done \((\d+) of (\d+)\)/);
    expect(Math.abs(Number(rate) - (100 * Number(done)) / Number(total))).toBeLessThanOrEqual(1);
    await expect(stats.getByRole('progressbar', { name: 'Task completion rate' })).toHaveAttribute('aria-valuenow', rate);
    await expect(stats.getByRole('list', { name: 'Rate by development area' }).locator('li').first()).toBeVisible();

    // Another week can be selected.
    const range = stats.locator('span.font-medium').first();
    const before = await range.textContent();
    await stats.getByRole('button', { name: 'Previous week' }).click();
    await expect(range).not.toHaveText(before);
  });
}

test('the child and a specialist who is not linked cannot read the statistics', async ({ page, request }) => {
  const childId = await demoChildId(request);
  const child = await apiAs(request, 'child', `/children/${childId}/stats?week=${isoDate(0)}`);
  expect(child.status).toBe(403);
  const unlinked = await apiAs(request, 'unlinked', `/children/${childId}/stats?week=${isoDate(0)}`);
  expect(unlinked.status).toBe(403);

  await loginAs(page, 'child');
  await expect(page.getByRole('heading', { name: 'Weekly statistics', exact: true })).toHaveCount(0);
});
