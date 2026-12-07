const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = require('../src/app');
const db = require('../src/db'); // NODE_ENV=test → in-memory DB

const addUser = (email, role) =>
  db.prepare('INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)').run(email, 'x', role, email).lastInsertRowid;

const addChild = (parentId, childUserId, name) =>
  db.prepare('INSERT INTO children (parent_id, user_id, name) VALUES (?, ?, ?)').run(parentId, childUserId, name).lastInsertRowid;

const link = (childId, specialistId) =>
  db.prepare("INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, 'teacher')").run(childId, specialistId);

const bearer = (id, role) => `Bearer ${jwt.sign({ sub: id, role }, process.env.JWT_SECRET, { expiresIn: '1h' })}`;

const WEEK = '2026-12-02';

// US-M7-03: statistics only for children the user may see. The route chain is
// authenticate → requireRole('parent', 'specialist') → requireChildAccess, which checks the
// current relation in the database on every request.
describe('Statistics only for children the user may see (US-M7-03)', () => {
  let parentId, otherParentId, linkedId, unlinkedId, laterUnlinkedId, childUserId, childId, otherChildId;

  beforeAll(() => {
    parentId = addUser('sa-parent@example.com', 'parent');
    otherParentId = addUser('sa-other-parent@example.com', 'parent');
    linkedId = addUser('sa-linked@example.com', 'specialist');
    unlinkedId = addUser('sa-unlinked@example.com', 'specialist');
    laterUnlinkedId = addUser('sa-later-unlinked@example.com', 'specialist');
    childUserId = addUser('sa-child@example.com', 'child');
    childId = addChild(parentId, childUserId, 'Access Child');
    otherChildId = addChild(otherParentId, null, 'Other Child');
    link(childId, linkedId);
    link(childId, laterUnlinkedId);
    db.prepare("INSERT INTO tasks (child_id, assigned_by, title, development_area, due_date, status) VALUES (?, ?, 'Read', 'Language', '2026-12-01', 'done')")
      .run(childId, parentId);
  });

  const stats = (id, auth) => request(app).get(`/api/children/${id}/stats?week=${WEEK}`).set('Authorization', auth);

  const expectRejected = (res) => {
    expect(res.status).toBe(403);
    expect(res.body.rate).toBeUndefined();
    expect(res.body.total).toBeUndefined();
  };

  test('the owning parent and a linked specialist get the statistics', async () => {
    for (const auth of [bearer(parentId, 'parent'), bearer(linkedId, 'specialist')]) {
      const res = await stats(childId, auth);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ total: 1, done: 1, rate: 100 });
    }
  });

  test('a specialist who is not linked is rejected', async () => {
    expectRejected(await stats(childId, bearer(unlinkedId, 'specialist')));
  });

  test('a specialist is rejected right after the unlink, although the token is still valid', async () => {
    const token = bearer(laterUnlinkedId, 'specialist');
    expect((await stats(childId, token)).status).toBe(200);

    db.prepare('DELETE FROM specialist_links WHERE child_id = ? AND specialist_id = ?').run(childId, laterUnlinkedId);

    expectRejected(await stats(childId, token));
  });

  test('a parent who does not own the child is rejected', async () => {
    expectRejected(await stats(childId, bearer(otherParentId, 'parent')));
  });

  test('the child is rejected, also for their own record', async () => {
    expectRejected(await stats(childId, bearer(childUserId, 'child')));
  });

  test('a linked specialist cannot read another child', async () => {
    expectRejected(await stats(otherChildId, bearer(linkedId, 'specialist')));
  });

  test.each([
    ['a child that does not exist', 99999],
    ['an invalid child id', 'abc'],
  ])('%s gives the same 403 as "not your child"', async (_, id) => {
    const res = await stats(id, bearer(parentId, 'parent'));
    expectRejected(res);
    expect(res.body.error).toBe('You are not allowed to access this child.');
  });
});
