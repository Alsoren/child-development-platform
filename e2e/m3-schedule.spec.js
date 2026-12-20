// M3 – Weekly schedule: the parent and linked specialists add events, events are listed in a
// weekly view; the child sees the upcoming events but cannot add any.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';
import { isoDate } from './test-data.js';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now();
const PARENT_EVENT = `E2E parent event ${stamp}`;
const SPECIALIST_EVENT = `E2E specialist event ${stamp}`;
const TOMORROW = isoDate(1); // in the future, so it also shows in the child's upcoming events

async function addEvent(page, title, { date = TOMORROW, start = '16:00', end = '17:00' } = {}) {
  const schedule = section(page, 'Weekly schedule');
  await schedule.getByLabel('Event title').fill(title);
  await schedule.getByLabel('Date', { exact: true }).fill(date);
  await schedule.getByLabel('Start').fill(start);
  await schedule.getByLabel('End').fill(end);
  await schedule.getByRole('button', { name: 'Add event' }).click();
  return schedule;
}

test('the parent adds an event and sees it in the weekly view', async ({ page }) => {
  await loginAs(page, 'parent');
  const schedule = await addEvent(page, PARENT_EVENT);

  const item = schedule.locator('li', { hasText: PARENT_EVENT });
  await expect(item).toBeVisible();
  await expect(item).toContainText(`${TOMORROW} · 16:00 to 17:00`);
});

test('an event whose end is before its start is rejected', async ({ page }) => {
  await loginAs(page, 'parent');
  const schedule = await addEvent(page, `E2E bad times ${stamp}`, { start: '17:00', end: '16:00' });

  await expect(schedule.getByRole('alert')).toHaveText('End time must be after the start time.');
  await expect(schedule.locator('li', { hasText: `E2E bad times ${stamp}` })).toHaveCount(0);
});

test('a linked specialist adds an event and the parent sees it', async ({ page }) => {
  await loginAs(page, 'specialist');
  const schedule = await addEvent(page, SPECIALIST_EVENT);
  await expect(schedule.locator('li', { hasText: SPECIALIST_EVENT })).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await loginAs(page, 'parent');
  const parentSchedule = section(page, 'Weekly schedule');
  // Move to the week of the event (it can be next week), then check it is listed.
  if (!(await parentSchedule.locator('li', { hasText: SPECIALIST_EVENT }).isVisible())) {
    await parentSchedule.getByRole('button', { name: 'Next week' }).click();
  }
  await expect(parentSchedule.locator('li', { hasText: SPECIALIST_EVENT })).toBeVisible();
});

test('the week can be changed with the week buttons', async ({ page }) => {
  await loginAs(page, 'parent');
  const schedule = section(page, 'Weekly schedule');
  const range = schedule.locator('span.font-medium').first();
  await expect(range).toContainText(' to ');
  const before = await range.textContent();

  await schedule.getByRole('button', { name: 'Next week' }).click();
  await expect(range).not.toHaveText(before);
  await schedule.getByRole('button', { name: 'Previous week' }).click();
  await expect(range).toHaveText(before);
});

test('the child sees the upcoming events but cannot add any', async ({ page, request }) => {
  await loginAs(page, 'child');
  const upcoming = section(page, 'Upcoming events');
  await expect(upcoming.locator('li', { hasText: PARENT_EVENT })).toBeVisible();

  await expect(page.getByLabel('Event title')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add event' })).toHaveCount(0);

  const childId = await demoChildId(request);
  const res = await apiAs(request, 'child', `/children/${childId}/events`, {
    method: 'POST',
    data: { title: 'not allowed', startAt: `${TOMORROW} 10:00`, endAt: `${TOMORROW} 11:00` },
  });
  expect(res.status).toBe(403);
});

test('a specialist who is not linked cannot read or add events', async ({ request }) => {
  const childId = await demoChildId(request);
  const read = await apiAs(request, 'unlinked', `/children/${childId}/events`);
  expect(read.status).toBe(403);

  const add = await apiAs(request, 'unlinked', `/children/${childId}/events`, {
    method: 'POST',
    data: { title: 'not allowed', startAt: `${TOMORROW} 10:00`, endAt: `${TOMORROW} 11:00` },
  });
  expect(add.status).toBe(403);
});
