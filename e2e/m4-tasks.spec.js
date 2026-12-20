// M4 – Tasks: the parent and linked specialists assign tasks, the child marks them done,
// and the assigner sees the status.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';
import { isoDate } from './test-data.js';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now();
const SPECIALIST_TASK = `E2E specialist task ${stamp}`;
const PARENT_TASK = `E2E parent task ${stamp}`;
const TODAY = isoDate(0);

async function assign(page, title, area, boardTitle) {
  const board = section(page, boardTitle);
  await board.getByLabel('Task title').fill(title);
  await board.getByLabel('Description').fill('Created by an end-to-end test.');
  await board.getByLabel('Development area').selectOption(area);
  await board.getByLabel('Due date').fill(TODAY);
  await board.getByRole('button', { name: 'Assign task' }).click();
  return board;
}

test('a linked specialist assigns a task and sees it as pending', async ({ page }) => {
  await loginAs(page, 'specialist');
  const board = await assign(page, SPECIALIST_TASK, 'Motor', 'Assigned tasks');

  const item = board.locator('li', { hasText: SPECIALIST_TASK });
  await expect(item).toBeVisible();
  await expect(item).toContainText(`Motor · due ${TODAY}`);
  await expect(item.getByText('pending', { exact: true })).toBeVisible();
});

test('the parent assigns a task too', async ({ page }) => {
  await loginAs(page, 'parent');
  const board = await assign(page, PARENT_TASK, 'Social', 'Tasks');
  await expect(board.locator('li', { hasText: PARENT_TASK })).toBeVisible();
});

test('the child sees the tasks and marks one as done', async ({ page }) => {
  await loginAs(page, 'child');
  const mine = section(page, 'My tasks');
  await expect(mine.locator('li', { hasText: PARENT_TASK })).toBeVisible();

  const item = mine.locator('li', { hasText: SPECIALIST_TASK });
  await expect(item).toBeVisible();
  await item.getByRole('button', { name: `Mark "${SPECIALIST_TASK}" as done` }).click();

  await expect(item.getByText('Done', { exact: true })).toBeVisible();
  await expect(item.getByRole('button')).toHaveCount(0);
});

test('the assigner sees the new status, the other task is still pending', async ({ page }) => {
  await loginAs(page, 'specialist');
  const board = section(page, 'Assigned tasks');
  await expect(board.locator('li', { hasText: SPECIALIST_TASK }).getByText('done', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await loginAs(page, 'parent');
  const parentBoard = section(page, 'Tasks');
  await expect(parentBoard.locator('li', { hasText: SPECIALIST_TASK }).getByText('done', { exact: true })).toBeVisible();
  await expect(parentBoard.locator('li', { hasText: PARENT_TASK }).getByText('pending', { exact: true })).toBeVisible();
});

test('the child cannot assign tasks and only the child can mark a task done', async ({ page, request }) => {
  await loginAs(page, 'child');
  await expect(page.getByRole('button', { name: 'Assign task' })).toHaveCount(0);

  const childId = await demoChildId(request);
  const assign = await apiAs(request, 'child', `/children/${childId}/tasks`, {
    method: 'POST',
    data: { title: 'not allowed', developmentArea: 'Motor', dueDate: TODAY },
  });
  expect(assign.status).toBe(403);

  const tasks = await apiAs(request, 'parent', `/children/${childId}/tasks?week=${TODAY}`);
  const task = tasks.body.tasks.find((t) => t.title === PARENT_TASK);
  const byParent = await apiAs(request, 'parent', `/children/${childId}/tasks/${task.id}/complete`, { method: 'POST' });
  expect(byParent.status).toBe(403);
});

test('a specialist who is not linked cannot read or assign tasks', async ({ request }) => {
  const childId = await demoChildId(request);
  const read = await apiAs(request, 'unlinked', `/children/${childId}/tasks`);
  expect(read.status).toBe(403);

  const add = await apiAs(request, 'unlinked', `/children/${childId}/tasks`, {
    method: 'POST',
    data: { title: 'not allowed', developmentArea: 'Motor', dueDate: TODAY },
  });
  expect(add.status).toBe(403);
});
