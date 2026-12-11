// M6 – Documents: upload, list and download PDF or image files; the child cannot see them.
import { test, expect } from '@playwright/test';
import { apiAs, demoChildId, loginAs, section } from './m5m6-helpers.js';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now();
const PDF_NAME = `e2e-report-${stamp}.pdf`;
const PNG_NAME = `e2e-photo-${stamp}.png`;

// Smallest valid-looking files. The server checks the content, not only the name.
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function upload(page, docs, file) {
  await docs.locator('#document-file').setInputFiles(file);
  await docs.getByRole('button', { name: 'Upload' }).click();
}

test('the parent uploads a PDF and it appears in the list', async ({ page }) => {
  await loginAs(page, 'parent');
  const docs = section(page, 'Documents');

  await upload(page, docs, { name: PDF_NAME, mimeType: 'application/pdf', buffer: pdf });

  const item = docs.locator('li', { hasText: PDF_NAME });
  await expect(item).toBeVisible();
  await expect(item).toContainText('PDF');
  await expect(item).toContainText('Demo Parent');
});

test('a linked specialist sees it and uploads an image', async ({ page }) => {
  await loginAs(page, 'specialist');
  const docs = section(page, 'Documents');
  await expect(docs.locator('li', { hasText: PDF_NAME })).toBeVisible();

  await upload(page, docs, { name: PNG_NAME, mimeType: 'image/png', buffer: png });

  const item = docs.locator('li', { hasText: PNG_NAME });
  await expect(item).toBeVisible();
  await expect(item).toContainText('PNG');
  await expect(item).toContainText('Demo Teacher');
});

test('a document can be downloaded under its own name', async ({ page }) => {
  await loginAs(page, 'parent');
  const docs = section(page, 'Documents');

  const downloadPromise = page.waitForEvent('download');
  await docs.getByRole('button', { name: `Download ${PDF_NAME}` }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(PDF_NAME);
});

test('a document can be viewed in a new tab', async ({ page }) => {
  await loginAs(page, 'parent');
  const docs = section(page, 'Documents');

  const popupPromise = page.waitForEvent('popup');
  await docs.getByRole('button', { name: `View ${PNG_NAME}` }).click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  expect(popup.url()).toMatch(/^blob:/);
});

test('a wrong file type and a file over 5 MB are rejected', async ({ page }) => {
  await loginAs(page, 'parent');
  const docs = section(page, 'Documents');

  await upload(page, docs, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(docs.getByRole('alert')).toHaveText('Only PDF, PNG or JPEG files are allowed.');

  const tooBig = Buffer.concat([pdf, Buffer.alloc(5 * 1024 * 1024)]); // a bit over 5 MB
  await upload(page, docs, { name: `too-big-${stamp}.pdf`, mimeType: 'application/pdf', buffer: tooBig });
  await expect(docs.getByRole('alert')).toContainText('too large');
  await expect(docs.locator('li', { hasText: `too-big-${stamp}.pdf` })).toHaveCount(0);
});

test('the child cannot see documents, in the page or in the API', async ({ page, request }) => {
  await loginAs(page, 'child');
  await expect(page.getByRole('heading', { name: 'Documents', exact: true })).toHaveCount(0);
  await expect(page.getByText(PDF_NAME)).toHaveCount(0);

  const childId = await demoChildId(request);
  const list = await apiAs(request, 'child', `/children/${childId}/documents`);
  expect(list.status).toBe(403);
});

test('a specialist who is not linked cannot list or download documents', async ({ request }) => {
  const childId = await demoChildId(request);
  const parentList = await apiAs(request, 'parent', `/children/${childId}/documents`);
  const doc = parentList.body.documents.find((d) => d.originalName === PDF_NAME);

  const list = await apiAs(request, 'unlinked', `/children/${childId}/documents`);
  expect(list.status).toBe(403);
  const file = await apiAs(request, 'unlinked', `/children/${childId}/documents/${doc.id}/download`);
  expect(file.status).toBe(403);
});
