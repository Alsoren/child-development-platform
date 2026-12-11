// Small helpers shared by the M5 and M6 end-to-end tests.
// If the team's common `login(page, role)` helper is merged, `loginAs` below can be replaced by it.
import { expect } from '@playwright/test';

export const PASSWORD = 'Password123'; // all demo accounts (see server/src/db/seed.js)
export const ACCOUNTS = {
  parent: 'parent@example.com',
  specialist: 'teacher@example.com', // linked to the demo child
  unlinked: 'unlinked@example.com', // a specialist who is NOT linked to the demo child
  child: 'child@example.com',
};

// Signs in through the real login form and waits for the role's own page.
export async function loginAs(page, who) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS[who]);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  const role = who === 'unlinked' ? 'specialist' : who;
  await expect(page).toHaveURL(new RegExp(`/${role}$`));
}

// A dashboard section, found by its heading (for example "Entries" or "Documents").
export const section = (page, title) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

// Calls the API directly (no browser page) and returns { status, body }.
export async function apiAs(request, who, path, options = {}) {
  const login = await request.post('/api/auth/login', { data: { email: ACCOUNTS[who], password: PASSWORD } });
  const { token } = await login.json();
  const res = await request.fetch(`/api${path}`, { ...options, headers: { Authorization: `Bearer ${token}` } });
  return { status: res.status(), body: await res.json().catch(() => null) };
}

// The id of the demo child, as the parent sees it.
export async function demoChildId(request) {
  const { body } = await apiAs(request, 'parent', '/children');
  return body.children[0].id;
}
