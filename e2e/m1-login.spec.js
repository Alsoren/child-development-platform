// M1 – Login and roles: email and password login; each role sees only its own screens;
// the API rejects requests without a valid login.
import { test, expect } from '@playwright/test';
import { ACCOUNTS, PASSWORD, apiAs, loginAs } from './m5m6-helpers.js';

const HOME = {
  parent: 'Parent dashboard',
  specialist: 'Specialist dashboard',
  child: 'My tasks',
};

for (const [who, title] of Object.entries(HOME)) {
  test(`a ${who} signs in and sees only their own screen`, async ({ page }) => {
    await loginAs(page, who);
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

    // Another role's page sends the user back to their own page.
    for (const other of Object.keys(HOME).filter((r) => r !== who)) {
      await page.goto(`/${other}`);
      await expect(page).toHaveURL(new RegExp(`/${who}$`));
      await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    }
  });
}

test('a wrong password is rejected with a message', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS.parent);
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Invalid email or password.');
  await expect(page).toHaveURL(/\/login$/);
});

test('a visitor who is not signed in is sent to the login page', async ({ page }) => {
  for (const role of ['parent', 'specialist', 'child']) {
    await page.goto(`/${role}`);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('logging out ends the session', async ({ page }) => {
  await loginAs(page, 'parent');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/parent');
  await expect(page).toHaveURL(/\/login$/);
});

test('the API rejects a request without a login and a wrong password', async ({ request }) => {
  const noToken = await request.get('/api/children');
  expect(noToken.status()).toBe(401);

  const wrong = await request.post('/api/auth/login', { data: { email: ACCOUNTS.parent, password: 'wrong' } });
  expect(wrong.status()).toBe(401);

  const ok = await request.post('/api/auth/login', { data: { email: ACCOUNTS.parent, password: PASSWORD } });
  expect(ok.status()).toBe(200);
  const { token, user } = await ok.json();
  expect(token).toBeTruthy();
  expect(user.role).toBe('parent');
});

test('each role sees only the children it is allowed to see', async ({ request }) => {
  const parent = await apiAs(request, 'parent', '/children');
  expect(parent.status).toBe(200);
  expect(parent.body.children.length).toBeGreaterThan(0);

  const linked = await apiAs(request, 'specialist', '/children');
  expect(linked.body.children.map((c) => c.name)).toContain('Demo Child');

  const unlinked = await apiAs(request, 'unlinked', '/children');
  expect(unlinked.status).toBe(200);
  expect(unlinked.body.children).toHaveLength(0);
});
