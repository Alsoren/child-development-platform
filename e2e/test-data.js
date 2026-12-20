// Small helpers for the end-to-end tests of M1 to M4, M7 and M8 (shared with m5m6-helpers.js).

// A local date as "YYYY-MM-DD", `offset` days from today (the app uses the local date too).
export function isoDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Runs `fn(request)` with an API client, for use in beforeAll and afterAll hooks
// (the `request` fixture of a single test is not available there).
export async function withApi(playwright, fn) {
  const request = await playwright.request.newContext({ baseURL: 'http://localhost:5173' });
  try {
    return await fn(request);
  } finally {
    await request.dispose();
  }
}
