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

describe('PUT /api/children/:id/entries/:entryId (US-M5-02)', () => {
  let secondTeacherId, ownId, othersId, otherChildEntryId;
  const put = (token, entryId, body, id = childId) =>
    request(app).put(`/api/children/${id}/entries/${entryId}`).set('Authorization', token).send(body);
  const row = (id) => db.prepare('SELECT * FROM entries WHERE id = ?').get(id);
  const addEntryRow = (cId, authorId, date, text) =>
    db.prepare('INSERT INTO entries (child_id, author_id, entry_date, text) VALUES (?, ?, ?, ?)').run(cId, authorId, date, text).lastInsertRowid;

  beforeAll(() => {
    secondTeacherId = addUser('e-second-teacher@example.com', 'specialist', 'Second Teacher');
    link(childId, secondTeacherId);
    ownId = addEntryRow(childId, teacherId, '2026-11-10', 'Original text');
    othersId = addEntryRow(childId, secondTeacherId, '2026-11-11', 'Second teacher wrote this');
    otherChildEntryId = addEntryRow(otherChildId, otherTeacherId, '2026-11-12', 'Other family entry');
  });

  test('is closed (401) without a token', async () => {
    const res = await request(app).put(`/api/children/${childId}/entries/${ownId}`).send({ text: 'x' });
    expect(res.status).toBe(401);
    expect(row(ownId).text).toBe('Original text');
  });

  test('the author edits the text: it is saved and marked "edited"', async () => {
    expect(row(ownId).edited).toBe(0);
    const res = await put(bearer(teacherId, 'specialist'), ownId, { text: '  Updated text  ' });
    expect(res.status).toBe(200);
    expect(res.body.entry).toMatchObject({
      id: ownId,
      childId,
      authorId: teacherId,
      authorName: 'Demo Teacher',
      entryDate: '2026-11-10',
      text: 'Updated text',
      edited: true,
    });
    expect(res.body.entry.editedAt).not.toBeNull();
    expect(row(ownId)).toMatchObject({ text: 'Updated text', edited: 1 });
  });

  test('the edited mark is visible to readers of the list', async () => {
    const res = await get(bearer(parentId, 'parent'));
    const entry = res.body.entries.find((e) => e.id === ownId);
    expect(entry).toMatchObject({ text: 'Updated text', edited: true });
  });

  test('the date can be changed too', async () => {
    const res = await put(bearer(teacherId, 'specialist'), ownId, { entryDate: '2026-11-09', text: 'Updated again' });
    expect(res.status).toBe(200);
    expect(res.body.entry).toMatchObject({ entryDate: '2026-11-09', text: 'Updated again', edited: true });
  });

  test('another linked specialist cannot edit the entry (403) and it stays unchanged', async () => {
    const res = await put(bearer(secondTeacherId, 'specialist'), ownId, { text: 'Hijacked' });
    expect(res.status).toBe(403);
    expect(row(ownId).text).toBe('Updated again');
    // ... and the first teacher cannot edit the second teacher's entry either
    const res2 = await put(bearer(teacherId, 'specialist'), othersId, { text: 'Hijacked' });
    expect(res2.status).toBe(403);
    expect(row(othersId)).toMatchObject({ text: 'Second teacher wrote this', edited: 0 });
  });

  test.each([
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
    ['the parent', () => bearer(parentId, 'parent')],
    ['the child', () => bearer(childUserId, 'child')],
  ])('%s cannot edit an entry', async (_name, token) => {
    const res = await put(token(), othersId, { text: 'Hijacked' });
    expect(res.status).toBe(403);
    expect(row(othersId)).toMatchObject({ text: 'Second teacher wrote this', edited: 0 });
  });

  test('an author whose link was removed cannot edit any more', async () => {
    db.prepare('DELETE FROM specialist_links WHERE child_id = ? AND specialist_id = ?').run(childId, secondTeacherId);
    const res = await put(bearer(secondTeacherId, 'specialist'), othersId, { text: 'Too late' });
    expect(res.status).toBe(403);
    expect(row(othersId).text).toBe('Second teacher wrote this');
    link(childId, secondTeacherId);
  });

  test.each([
    ['an unknown entry', 99999],
    ['an entry id that is not a number', 'abc'],
    ['an entry of another child', () => otherChildEntryId],
  ])('gives 404 for %s', async (_name, entryId) => {
    const id = typeof entryId === 'function' ? entryId() : entryId;
    const res = await put(bearer(teacherId, 'specialist'), id, { text: 'x' });
    expect(res.status).toBe(404);
    expect(row(otherChildEntryId)).toMatchObject({ text: 'Other family entry', edited: 0 });
  });

  test.each([
    ['empty text', { text: '' }],
    ['text of only spaces', { text: '   ' }],
    ['no text', { entryDate: '2026-11-10' }],
    ['text that is not a string', { text: 42 }],
    ['a date in the wrong format', { entryDate: '10.11.2026', text: 'x' }],
    ['a date that does not exist', { entryDate: '2026-02-30', text: 'x' }],
  ])('rejects %s with 400 and changes nothing', async (_name, body) => {
    const before = row(ownId);
    const res = await put(bearer(teacherId, 'specialist'), ownId, body);
    expect(res.status).toBe(400);
    expect(row(ownId)).toEqual(before);
  });

  test('rejects a request without a body with 400', async () => {
    const res = await request(app)
      .put(`/api/children/${childId}/entries/${ownId}`)
      .set('Authorization', bearer(teacherId, 'specialist'));
    expect(res.status).toBe(400);
  });
});

describe('limit of 2000 characters for the text of an entry', () => {
  const teacher = () => bearer(teacherId, 'specialist');
  const edit = (id, text) =>
    request(app).put(`/api/children/${childId}/entries/${id}`).set('Authorization', teacher()).send({ text });
  const row = (id) => db.prepare('SELECT * FROM entries WHERE id = ?').get(id);

  test('accepts a text of exactly 2000 characters when adding', async () => {
    const res = await post(teacher(), { entryDate: '2026-12-06', text: 'a'.repeat(2000) });
    expect(res.status).toBe(201);
    expect(res.body.entry.text).toHaveLength(2000);
  });

  test('counts the length after trimming the spaces around the text', async () => {
    const res = await post(teacher(), { entryDate: '2026-12-06', text: `  ${'a'.repeat(2000)}  ` });
    expect(res.status).toBe(201);
  });

  test('rejects a text of 2001 characters when adding (400) and saves nothing', async () => {
    const before = entryCount();
    const res = await post(teacher(), { entryDate: '2026-12-06', text: 'a'.repeat(2001) });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/2000/);
    expect(entryCount()).toBe(before);
  });

  test('applies the same limit when editing', async () => {
    const created = await post(teacher(), { entryDate: '2026-12-06', text: 'Short' });
    const id = created.body.entry.id;

    const tooLong = await edit(id, 'a'.repeat(2001));
    expect(tooLong.status).toBe(400);
    expect(row(id)).toMatchObject({ text: 'Short', edited: 0 });

    const ok = await edit(id, 'a'.repeat(2000));
    expect(ok.status).toBe(200);
    expect(ok.body.entry.text).toHaveLength(2000);
  });
});
