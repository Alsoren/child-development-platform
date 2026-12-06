const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
// The uploaded files of the tests go to a temporary folder, never to server/uploads.
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-uploads-'));
process.env.UPLOAD_DIR = uploadDir;

const app = require('../src/app');
const db = require('../src/db'); // NODE_ENV=test → in-memory DB

const addUser = (email, role, name = email) =>
  db.prepare('INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)').run(email, 'x', role, name).lastInsertRowid;
const addChild = (parentId, childUserId, name) =>
  db.prepare('INSERT INTO children (parent_id, user_id, name) VALUES (?, ?, ?)').run(parentId, childUserId, name).lastInsertRowid;
const link = (childId, specialistId) =>
  db.prepare("INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, 'teacher')").run(childId, specialistId);

const bearer = (id, role) => `Bearer ${jwt.sign({ sub: id, role }, process.env.JWT_SECRET, { expiresIn: '1h' })}`;

// Small files that start with the real signature of their type.
const fileOf = (head, size = 64) => {
  const buffer = Buffer.alloc(size, 0x20);
  Buffer.from(head).copy(buffer);
  return buffer;
};
const pdf = (size) => fileOf('%PDF-1.4\n%%EOF', size);
const png = (size) => fileOf([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], size);
const jpeg = (size) => fileOf([0xff, 0xd8, 0xff, 0xe0], size);

const MB5 = 5 * 1024 * 1024;
const storedFiles = () => (fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir) : []);
const documentCount = () => db.prepare('SELECT COUNT(*) AS n FROM documents').get().n;

const binary = (res, callback) => {
  const chunks = [];
  res.on('data', (chunk) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
};

let parentId, otherParentId, teacherId, otherTeacherId, unlinkedId, childUserId, childId, otherChildId;

beforeAll(() => {
  parentId = addUser('d-parent@example.com', 'parent', 'Demo Parent');
  otherParentId = addUser('d-other-parent@example.com', 'parent');
  teacherId = addUser('d-teacher@example.com', 'specialist', 'Demo Teacher');
  otherTeacherId = addUser('d-other-teacher@example.com', 'specialist');
  unlinkedId = addUser('d-unlinked@example.com', 'specialist');
  childUserId = addUser('d-child@example.com', 'child');
  childId = addChild(parentId, childUserId, 'Demo Child');
  otherChildId = addChild(otherParentId, null, 'Other Child');
  link(childId, teacherId);
  link(otherChildId, otherTeacherId);
});

afterAll(() => fs.rmSync(uploadDir, { recursive: true, force: true }));

const upload = (token, buffer, { filename = 'report.pdf', contentType = 'application/pdf', id = childId, field = 'file' } = {}) =>
  request(app).post(`/api/children/${id}/documents`).set('Authorization', token).attach(field, buffer, { filename, contentType });
const list = (token, id = childId) => request(app).get(`/api/children/${id}/documents`).set('Authorization', token);
const download = (token, docId, { id = childId, query = '' } = {}) =>
  request(app)
    .get(`/api/children/${id}/documents/${docId}/download${query}`)
    .set('Authorization', token)
    .buffer(true)
    .parse(binary);

describe('POST /api/children/:id/documents (US-M6-01)', () => {
  test('is closed (401) without a token', async () => {
    const before = documentCount();
    const res = await request(app).post(`/api/children/${childId}/documents`).attach('file', pdf(), { filename: 'a.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(401);
    expect(documentCount()).toBe(before);
  });

  test('the parent uploads a PDF: it is stored and described', async () => {
    const files = storedFiles().length;
    const res = await upload(bearer(parentId, 'parent'), pdf(200), { filename: 'report.pdf' });
    expect(res.status).toBe(201);
    expect(res.body.document).toMatchObject({
      childId,
      uploadedBy: parentId,
      uploaderName: 'Demo Parent',
      originalName: 'report.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 200,
    });
    expect(res.body.document.uploadedAt).toBeTruthy();
    expect(res.body.document.storedName).toBeUndefined(); // the server's file name is not shown
    expect(storedFiles()).toHaveLength(files + 1);
  });

  test('a linked specialist uploads a PNG and a JPEG', async () => {
    const png1 = await upload(bearer(teacherId, 'specialist'), png(), { filename: 'photo.png', contentType: 'image/png' });
    expect(png1.status).toBe(201);
    expect(png1.body.document).toMatchObject({ mimeType: 'image/png', uploaderName: 'Demo Teacher' });
    const jpg = await upload(bearer(teacherId, 'specialist'), jpeg(), { filename: 'photo.jpg', contentType: 'image/jpeg' });
    expect(jpg.status).toBe(201);
    expect(jpg.body.document.mimeType).toBe('image/jpeg');
  });

  test('a file of exactly 5 MB is accepted', async () => {
    const res = await upload(bearer(parentId, 'parent'), pdf(MB5), { filename: 'five-mb.pdf' });
    expect(res.status).toBe(201);
    expect(res.body.document.sizeBytes).toBe(MB5);
  });

  test('the type name may be written in capital letters, and "image/jpg" counts as JPEG', async () => {
    const upper = await upload(bearer(parentId, 'parent'), pdf(), { filename: 'upper.pdf', contentType: 'APPLICATION/PDF' });
    expect(upper.status).toBe(201);
    expect(upper.body.document.mimeType).toBe('application/pdf');

    const alias = await upload(bearer(parentId, 'parent'), jpeg(), { filename: 'alias.jpg', contentType: 'image/jpg' });
    expect(alias.status).toBe(201);
    expect(alias.body.document.mimeType).toBe('image/jpeg');
  });

  test('a PDF may have a few bytes before its header, but not more than 1024', async () => {
    const early = await upload(bearer(parentId, 'parent'), Buffer.concat([Buffer.from('\n\n  '), pdf()]), { filename: 'early.pdf' });
    expect(early.status).toBe(201);

    const before = { rows: documentCount(), files: storedFiles().length };
    const late = await upload(bearer(parentId, 'parent'), Buffer.concat([Buffer.alloc(2000, 0x20), pdf()]), { filename: 'late.pdf' });
    expect(late.status).toBe(400);
    expect(late.body.error).toMatch(/not a valid/i);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test('a file name is cut to 255 characters', async () => {
    const res = await upload(bearer(parentId, 'parent'), pdf(), { filename: `${'a'.repeat(300)}.pdf` });
    expect(res.status).toBe(201);
    expect(res.body.document.originalName).toHaveLength(255);
  });

  test('rejects an upload with too many extra form fields', async () => {
    const before = { rows: documentCount(), files: storedFiles().length };
    let req = request(app).post(`/api/children/${childId}/documents`).set('Authorization', bearer(parentId, 'parent'));
    for (let i = 0; i < 6; i += 1) req = req.field(`extra${i}`, 'x');
    const res = await req.attach('file', pdf(), { filename: 'a.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test('a file over 5 MB is rejected with a clear message and nothing is stored', async () => {
    const before = { rows: documentCount(), files: storedFiles().length };
    const res = await upload(bearer(parentId, 'parent'), pdf(MB5 + 1), { filename: 'big.pdf' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/too large/i);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test.each([
    ['a text file', () => Buffer.from('hello'), 'notes.txt', 'text/plain'],
    ['a Word file', () => fileOf('PK'), 'cv.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['an SVG image', () => Buffer.from('<svg></svg>'), 'logo.svg', 'image/svg+xml'],
    ['a type name that is an Object property ("constructor")', () => Buffer.from('x'), 'a.bin', 'constructor'],
    ['a type name that is an Object property ("__proto__")', () => Buffer.from('x'), 'b.bin', '__proto__'],
  ])('rejects %s (another type) and stores nothing', async (_name, content, filename, contentType) => {
    const before = { rows: documentCount(), files: storedFiles().length };
    const res = await upload(bearer(parentId, 'parent'), content(), { filename, contentType });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/PDF, PNG or JPEG/);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test.each([
    ['text sent as a PDF', () => Buffer.from('this is not a pdf'), 'fake.pdf', 'application/pdf'],
    ['a JPEG sent as a PNG', () => jpeg(), 'fake.png', 'image/png'],
  ])('rejects %s because the content does not match', async (_name, content, filename, contentType) => {
    const before = { rows: documentCount(), files: storedFiles().length };
    const res = await upload(bearer(parentId, 'parent'), content(), { filename, contentType });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not a valid/i);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test('rejects an empty file', async () => {
    const res = await upload(bearer(parentId, 'parent'), Buffer.alloc(0), { filename: 'empty.pdf' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/empty/i);
  });

  test('rejects a request without a file and a file in the wrong field', async () => {
    const none = await request(app).post(`/api/children/${childId}/documents`).set('Authorization', bearer(parentId, 'parent')).field('note', 'x');
    expect(none.status).toBe(400);
    expect(none.body.error).toMatch(/choose a file/i);

    const wrong = await upload(bearer(parentId, 'parent'), pdf(), { field: 'document' });
    expect(wrong.status).toBe(400);
  });

  test.each([
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
    ['the parent of another child', () => bearer(otherParentId, 'parent')],
    ['the child', () => bearer(childUserId, 'child')],
  ])('%s cannot upload (403) and nothing is stored', async (_name, token) => {
    const before = { rows: documentCount(), files: storedFiles().length };
    const res = await upload(token(), pdf());
    expect(res.status).toBe(403);
    expect({ rows: documentCount(), files: storedFiles().length }).toEqual(before);
  });

  test('an unknown child gives 403', async () => {
    expect((await upload(bearer(parentId, 'parent'), pdf(), { id: 99999 })).status).toBe(403);
  });

  test('the file is stored under a random name inside the upload folder, whatever the original name', async () => {
    const res = await upload(bearer(parentId, 'parent'), pdf(), { filename: '../../evil.pdf' });
    expect(res.status).toBe(201);
    expect(res.body.document.originalName).toBe('evil.pdf');
    const row = db.prepare('SELECT stored_name FROM documents WHERE id = ?').get(res.body.document.id);
    expect(row.stored_name).toMatch(/^[0-9a-f-]{36}\.pdf$/);
    expect(fs.existsSync(path.join(uploadDir, row.stored_name))).toBe(true);
  });

  test('keeps non-English letters of the file name', async () => {
    const res = await upload(bearer(parentId, 'parent'), pdf(), { filename: 'şubat raporu.pdf' });
    expect(res.status).toBe(201);
    expect(res.body.document.originalName).toBe('şubat raporu.pdf');
  });
});

describe('GET /api/children/:id/documents (US-M6-02, US-M6-04)', () => {
  let otherDocId;

  beforeAll(async () => {
    const res = await upload(bearer(otherTeacherId, 'specialist'), pdf(), { filename: 'other-family.pdf', id: otherChildId });
    otherDocId = res.body.document.id;
  });

  test('is closed (401) without a token', async () => {
    expect((await request(app).get(`/api/children/${childId}/documents`)).status).toBe(401);
  });

  test('the parent sees name, type, uploader and date of every document of the child, newest first', async () => {
    const res = await list(bearer(parentId, 'parent'));
    expect(res.status).toBe(200);
    const docs = res.body.documents;
    expect(docs.length).toBeGreaterThan(3);
    const ids = docs.map((d) => d.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
    for (const doc of docs) {
      expect(doc).toEqual(
        expect.objectContaining({
          originalName: expect.any(String),
          mimeType: expect.stringMatching(/^(application\/pdf|image\/png|image\/jpeg)$/),
          uploaderName: expect.any(String),
          uploadedAt: expect.any(String),
          sizeBytes: expect.any(Number),
        })
      );
      expect(doc.childId).toBe(childId);
      expect(doc.storedName).toBeUndefined();
    }
    expect(docs.some((d) => d.originalName === 'other-family.pdf')).toBe(false);
  });

  test('a linked specialist sees the list too', async () => {
    const res = await list(bearer(teacherId, 'specialist'));
    expect(res.status).toBe(200);
    expect(res.body.documents.some((d) => d.uploaderName === 'Demo Teacher')).toBe(true);
  });

  test('the child gets 403 and no document (US-M6-04)', async () => {
    const res = await list(bearer(childUserId, 'child'));
    expect(res.status).toBe(403);
    expect(res.body.documents).toBeUndefined();
  });

  test.each([
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
    ['the parent of another child', () => bearer(otherParentId, 'parent')],
  ])('%s gets 403', async (_name, token) => {
    expect((await list(token())).status).toBe(403);
  });

  test('the other family has its own list', async () => {
    const res = await list(bearer(otherParentId, 'parent'), otherChildId);
    expect(res.body.documents.map((d) => d.id)).toEqual([otherDocId]);
  });
});

describe('GET /api/children/:id/documents/:docId/download (US-M6-03, US-M6-04)', () => {
  let docId, otherDocId, content;

  beforeAll(async () => {
    content = Buffer.concat([pdf(300), Buffer.from([0, 1, 2, 250, 251, 252, 253, 254, 255])]);
    docId = (await upload(bearer(parentId, 'parent'), content, { filename: 'child report.pdf' })).body.document.id;
    otherDocId = (await upload(bearer(otherTeacherId, 'specialist'), pdf(), { filename: 'x.pdf', id: otherChildId })).body.document.id;
  });

  test('is closed (401) without a token', async () => {
    expect((await request(app).get(`/api/children/${childId}/documents/${docId}/download`)).status).toBe(401);
  });

  test('the parent downloads the file: the bytes are unchanged', async () => {
    const res = await download(bearer(parentId, 'parent'), docId);
    expect(res.status).toBe(200);
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.equals(content)).toBe(true);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toMatch(/^attachment/);
    expect(res.headers['content-disposition']).toMatch(/child%20report\.pdf|child report\.pdf/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  test('a linked specialist views the file in the browser with "?view=1"', async () => {
    const res = await download(bearer(teacherId, 'specialist'), docId, { query: '?view=1' });
    expect(res.status).toBe(200);
    expect(res.body.equals(content)).toBe(true);
    expect(res.headers['content-disposition']).toMatch(/^inline/);
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  test('an image keeps its type', async () => {
    const image = png(128);
    const up = await upload(bearer(parentId, 'parent'), image, { filename: 'p.png', contentType: 'image/png' });
    const res = await download(bearer(parentId, 'parent'), up.body.document.id);
    expect(res.headers['content-type']).toMatch(/image\/png/);
    expect(res.body.equals(image)).toBe(true);
  });

  test('the child gets 403 and no bytes (US-M6-04)', async () => {
    const res = await download(bearer(childUserId, 'child'), docId);
    expect(res.status).toBe(403);
    expect(res.headers['content-type']).not.toMatch(/pdf/);
  });

  test.each([
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
    ['the parent of another child', () => bearer(otherParentId, 'parent')],
  ])('%s cannot download (403)', async (_name, token) => {
    expect((await download(token(), docId)).status).toBe(403);
  });

  test('a specialist whose link was removed cannot download any more', async () => {
    const tempId = addUser('d-temp@example.com', 'specialist');
    link(childId, tempId);
    expect((await download(bearer(tempId, 'specialist'), docId)).status).toBe(200);
    db.prepare('DELETE FROM specialist_links WHERE child_id = ? AND specialist_id = ?').run(childId, tempId);
    expect((await download(bearer(tempId, 'specialist'), docId)).status).toBe(403);
  });

  test.each([
    ['an unknown document', () => 99999],
    ['a document id that is not a number', () => 'abc'],
    ['a document of another child', () => otherDocId],
  ])('gives 404 for %s', async (_name, id) => {
    expect((await download(bearer(parentId, 'parent'), id())).status).toBe(404);
  });

  test('gives 404 when the file is missing on disk', async () => {
    const up = await upload(bearer(parentId, 'parent'), pdf(), { filename: 'gone.pdf' });
    const { stored_name: storedName } = db.prepare('SELECT stored_name FROM documents WHERE id = ?').get(up.body.document.id);
    fs.rmSync(path.join(uploadDir, storedName));
    const res = await download(bearer(parentId, 'parent'), up.body.document.id);
    expect(res.status).toBe(404);
  });
});
