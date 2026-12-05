const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = require('../src/app');
const db = require('../src/db'); // NODE_ENV=test → in-memory DB

const addUser = (email, role, name = email) =>
  db.prepare('INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)').run(email, 'x', role, name).lastInsertRowid;

const addChild = (parentId, childUserId, name) =>
  db.prepare('INSERT INTO children (parent_id, user_id, name) VALUES (?, ?, ?)').run(parentId, childUserId, name).lastInsertRowid;

const link = (childId, specialistId) =>
  db.prepare("INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, 'teacher')").run(childId, specialistId);

const bearer = (id, role) => `Bearer ${jwt.sign({ sub: id, role }, process.env.JWT_SECRET, { expiresIn: '1h' })}`;
const entryCount = () => db.prepare('SELECT COUNT(*) AS n FROM entries').get().n;

let parentId, otherParentId, teacherId, otherTeacherId, unlinkedId, childUserId, childId, otherChildId;

beforeAll(() => {
  parentId = addUser('e-parent@example.com', 'parent');
  otherParentId = addUser('e-other-parent@example.com', 'parent');
  teacherId = addUser('e-teacher@example.com', 'specialist', 'Demo Teacher');
  otherTeacherId = addUser('e-other-teacher@example.com', 'specialist');
  unlinkedId = addUser('e-unlinked@example.com', 'specialist');
  childUserId = addUser('e-child@example.com', 'child');
  childId = addChild(parentId, childUserId, 'Demo Child');
  otherChildId = addChild(otherParentId, null, 'Other Child');
  link(childId, teacherId);
  link(otherChildId, otherTeacherId);
});

const validEntry = { entryDate: '2026-12-01', text: 'Joined the group game and took turns.' };
const post = (token, body, id = childId) =>
  request(app).post(`/api/children/${id}/entries`).set('Authorization', token).send(body);
const get = (token, id = childId) =>
  request(app).get(`/api/children/${id}/entries`).set('Authorization', token);

describe('POST /api/children/:id/entries (US-M5-01)', () => {
  test('is closed (401) without a token', async () => {
    const before = entryCount();
    const res = await request(app).post(`/api/children/${childId}/entries`).send(validEntry);
    expect(res.status).toBe(401);
    expect(entryCount()).toBe(before);
  });

  test('a linked specialist saves a dated entry with their name', async () => {
    const before = entryCount();
    const res = await post(bearer(teacherId, 'specialist'), validEntry);
    expect(res.status).toBe(201);
    expect(res.body.entry).toMatchObject({
      childId,
      authorId: teacherId,
      authorName: 'Demo Teacher',
      entryDate: '2026-12-01',
      text: 'Joined the group game and took turns.',
      edited: false,
      editedAt: null,
    });
    expect(typeof res.body.entry.id).toBe('number');
    expect(entryCount()).toBe(before + 1);
  });

  test('trims the text', async () => {
    const res = await post(bearer(teacherId, 'specialist'), { entryDate: '2026-12-02', text: '  Calm today.  ' });
    expect(res.status).toBe(201);
    expect(res.body.entry.text).toBe('Calm today.');
  });

  test('an unlinked specialist is rejected and nothing is saved', async () => {
    const before = entryCount();
    const res = await post(bearer(unlinkedId, 'specialist'), validEntry);
    expect(res.status).toBe(403);
    expect(entryCount()).toBe(before);
  });

  test('a specialist linked only to another child is rejected', async () => {
    const before = entryCount();
    const res = await post(bearer(otherTeacherId, 'specialist'), validEntry);
    expect(res.status).toBe(403);
    expect(entryCount()).toBe(before);
  });

  test('a specialist whose link was removed is rejected at once', async () => {
    const tempId = addUser('e-temp@example.com', 'specialist');
    link(childId, tempId);
    expect((await post(bearer(tempId, 'specialist'), validEntry)).status).toBe(201);
    db.prepare('DELETE FROM specialist_links WHERE child_id = ? AND specialist_id = ?').run(childId, tempId);
    expect((await post(bearer(tempId, 'specialist'), validEntry)).status).toBe(403);
  });

  test.each([
    ['the parent', () => bearer(parentId, 'parent')],
    ['the child', () => bearer(childUserId, 'child')],
  ])('%s cannot add an entry', async (_name, token) => {
    const before = entryCount();
    const res = await post(token(), validEntry);
    expect(res.status).toBe(403);
    expect(entryCount()).toBe(before);
  });

  test('an unknown or invalid child id gives 403', async () => {
    expect((await post(bearer(teacherId, 'specialist'), validEntry, 99999)).status).toBe(403);
    expect((await post(bearer(teacherId, 'specialist'), validEntry, 'abc')).status).toBe(403);
  });

  test.each([
    ['no date', { text: 'Some text' }],
    ['a date in the wrong format', { entryDate: '01.12.2026', text: 'Some text' }],
    ['a date that does not exist', { entryDate: '2026-02-30', text: 'Some text' }],
    ['a date that is not text', { entryDate: 20261201, text: 'Some text' }],
  ])('rejects %s with 400', async (_name, body) => {
    const before = entryCount();
    const res = await post(bearer(teacherId, 'specialist'), body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/date/i);
    expect(entryCount()).toBe(before);
  });

  test.each([
    ['no text', { entryDate: '2026-12-01' }],
    ['empty text', { entryDate: '2026-12-01', text: '' }],
    ['text of only spaces', { entryDate: '2026-12-01', text: '   ' }],
    ['text that is not a string', { entryDate: '2026-12-01', text: 42 }],
  ])('rejects %s with 400', async (_name, body) => {
    const before = entryCount();
    const res = await post(bearer(teacherId, 'specialist'), body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Text is required.');
    expect(entryCount()).toBe(before);
  });

  test('rejects a request without a body with 400', async () => {
    const res = await request(app)
      .post(`/api/children/${childId}/entries`)
      .set('Authorization', bearer(teacherId, 'specialist'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/children/:id/entries (entry list, US-M5-03 and US-M5-04)', () => {
  beforeAll(async () => {
    await post(bearer(teacherId, 'specialist'), { entryDate: '2026-11-20', text: 'Older entry' });
    await post(bearer(teacherId, 'specialist'), { entryDate: '2026-12-05', text: 'Newest entry' });
    await post(bearer(otherTeacherId, 'specialist'), { entryDate: '2026-12-05', text: 'Other family' }, otherChildId);
  });

  test('is closed (401) without a token', async () => {
    expect((await request(app).get(`/api/children/${childId}/entries`)).status).toBe(401);
  });

  test('a linked specialist reads the entries of the child, newest date first', async () => {
    const res = await get(bearer(teacherId, 'specialist'));
    expect(res.status).toBe(200);
    const dates = res.body.entries.map((e) => e.entryDate);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(res.body.entries[0]).toMatchObject({ text: 'Newest entry', authorName: 'Demo Teacher', edited: false });
    expect(res.body.entries.every((e) => e.childId === childId)).toBe(true);
    expect(res.body.entries.some((e) => e.text === 'Other family')).toBe(false);
  });

  test('the parent of the child reads the entries', async () => {
    const res = await get(bearer(parentId, 'parent'));
    expect(res.status).toBe(200);
    expect(res.body.entries.length).toBeGreaterThan(0);
  });

  test('shows the "edited" mark of an entry that was edited', async () => {
    const { id } = db.prepare("SELECT id FROM entries WHERE text = 'Older entry'").get();
    db.prepare("UPDATE entries SET edited = 1, edited_at = datetime('now') WHERE id = ?").run(id);
    const res = await get(bearer(parentId, 'parent'));
    const edited = res.body.entries.find((e) => e.id === id);
    expect(edited.edited).toBe(true);
    expect(edited.editedAt).not.toBeNull();
  });

  test('the child gets 403 and no entry (US-M5-04)', async () => {
    const res = await get(bearer(childUserId, 'child'));
    expect(res.status).toBe(403);
    expect(res.body.entries).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/Newest entry/);
  });

  test.each([
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
    ['the parent of another child', () => bearer(otherParentId, 'parent')],
  ])('%s gets 403', async (_name, token) => {
    expect((await get(token())).status).toBe(403);
  });
});
