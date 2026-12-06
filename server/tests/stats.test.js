const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const app = require('../src/app');
const db = require('../src/db'); // NODE_ENV=test → in-memory DB
const { completionRate, ratesByArea } = require('../src/services/statsService');

const addUser = (email, role) =>
  db.prepare('INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)').run(email, 'x', role, email).lastInsertRowid;

const addChild = (parentId, childUserId, name) =>
  db.prepare('INSERT INTO children (parent_id, user_id, name) VALUES (?, ?, ?)').run(parentId, childUserId, name).lastInsertRowid;

const addTask = (forChildId, assignedBy, dueDate, status = 'pending', area = 'Language') =>
  db
    .prepare("INSERT INTO tasks (child_id, assigned_by, title, development_area, due_date, status) VALUES (?, ?, 'Task', ?, ?, ?)")
    .run(forChildId, assignedBy, area, dueDate, status).lastInsertRowid;

const bearer = (id, role) => `Bearer ${jwt.sign({ sub: id, role }, process.env.JWT_SECRET, { expiresIn: '1h' })}`;

// Week of Monday 2026-11-30 to Sunday 2026-12-06.
const WEEK = '2026-12-02';

describe('completionRate (US-M7-01, computed in code)', () => {
  const tasks = (done, pending) => [
    ...Array(done).fill({ status: 'done' }),
    ...Array(pending).fill({ status: 'pending' }),
  ];

  test('3 of 5 tasks done gives 60%', () => {
    expect(completionRate(tasks(3, 2))).toEqual({ total: 5, done: 3, rate: 60 });
  });

  test('a week with no tasks has no rate', () => {
    expect(completionRate([])).toEqual({ total: 0, done: 0, rate: null });
  });

  test('all done gives 100% and none done gives 0%', () => {
    expect(completionRate(tasks(4, 0)).rate).toBe(100);
    expect(completionRate(tasks(0, 4)).rate).toBe(0);
  });

  test('the rate is rounded to a whole percentage', () => {
    expect(completionRate(tasks(1, 2)).rate).toBe(33);
    expect(completionRate(tasks(2, 1)).rate).toBe(67);
  });
});

describe('ratesByArea (US-M7-02, computed in code)', () => {
  const task = (area, status) => ({ development_area: area, status });

  test('gives the rate of each area that has tasks, in the fixed area order', () => {
    const tasks = [
      task('Social', 'done'), task('Language', 'done'), task('Language', 'pending'),
      task('Social', 'done'), task('Motor', 'pending'), task('Language', 'done'),
    ];
    expect(ratesByArea(tasks)).toEqual([
      { area: 'Language', total: 3, done: 2, rate: 67 },
      { area: 'Motor', total: 1, done: 0, rate: 0 },
      { area: 'Social', total: 2, done: 2, rate: 100 },
    ]);
  });

  test('leaves out the areas without tasks', () => {
    expect(ratesByArea([task('Emotional', 'done')]).map((a) => a.area)).toEqual(['Emotional']);
    expect(ratesByArea([])).toEqual([]);
  });

  test('the area totals add up to the week total', () => {
    const tasks = [task('Language', 'done'), task('Cognitive', 'pending'), task('Cognitive', 'done')];
    const byArea = ratesByArea(tasks);
    expect(byArea.reduce((n, a) => n + a.total, 0)).toBe(completionRate(tasks).total);
    expect(byArea.reduce((n, a) => n + a.done, 0)).toBe(completionRate(tasks).done);
  });
});

describe('GET /api/children/:id/stats (US-M7-01)', () => {
  let parentId, specialistId, unlinkedId, childUserId, childId, emptyChildId;

  beforeAll(() => {
    parentId = addUser('st-parent@example.com', 'parent');
    specialistId = addUser('st-teacher@example.com', 'specialist');
    unlinkedId = addUser('st-unlinked@example.com', 'specialist');
    childUserId = addUser('st-child@example.com', 'child');
    childId = addChild(parentId, childUserId, 'Stats Child');
    emptyChildId = addChild(parentId, null, 'Empty Child');
    db.prepare("INSERT INTO specialist_links (child_id, specialist_id, specialist_type) VALUES (?, ?, 'teacher')")
      .run(childId, specialistId);

    // 5 tasks in the week (Monday and Sunday included), 3 of them done.
    addTask(childId, parentId, '2026-11-30', 'done', 'Language');
    addTask(childId, parentId, '2026-12-01', 'done', 'Motor');
    addTask(childId, specialistId, '2026-12-03', 'done', 'Language');
    addTask(childId, specialistId, '2026-12-04', 'pending', 'Language');
    addTask(childId, parentId, '2026-12-06', 'pending', 'Motor');
    // Outside the week: must not be counted.
    addTask(childId, parentId, '2026-11-29', 'done');
    addTask(childId, parentId, '2026-12-07');
  });

  const stats = (id, auth, week = WEEK) =>
    request(app).get(`/api/children/${id}/stats${week ? `?week=${week}` : ''}`).set('Authorization', auth);

  test('the parent gets 60% for a week with 5 tasks of which 3 are done', async () => {
    const res = await stats(childId, bearer(parentId, 'parent'));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ weekStart: '2026-11-30', weekEnd: '2026-12-06', total: 5, done: 3, rate: 60 });
  });

  test('the rate is also split by development area (US-M7-02)', async () => {
    const res = await stats(childId, bearer(parentId, 'parent'));
    expect(res.body.byArea).toEqual([
      { area: 'Language', total: 3, done: 2, rate: 67 },
      { area: 'Motor', total: 2, done: 1, rate: 50 },
    ]);
  });

  test('a linked specialist gets the same statistics', async () => {
    const res = await stats(childId, bearer(specialistId, 'specialist'));
    expect(res.status).toBe(200);
    expect(res.body.rate).toBe(60);
  });

  test('a week with no tasks returns no rate', async () => {
    const res = await stats(emptyChildId, bearer(parentId, 'parent'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ weekStart: '2026-11-30', weekEnd: '2026-12-06', total: 0, done: 0, rate: null, byArea: [] });
  });

  test('without a week the current week is used', async () => {
    const res = await stats(childId, bearer(parentId, 'parent'), null);
    expect(res.status).toBe(200);
    expect(res.body.weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('an invalid week gives 400', async () => {
    const res = await stats(childId, bearer(parentId, 'parent'), '2026-13-40');
    expect(res.status).toBe(400);
  });

  test.each([
    ['the child', () => bearer(childUserId, 'child')],
    ['an unlinked specialist', () => bearer(unlinkedId, 'specialist')],
  ])('%s gets 403 and no statistics', async (_, auth) => {
    const res = await stats(childId, auth());
    expect(res.status).toBe(403);
    expect(res.body.rate).toBeUndefined();
  });

  test('a request without a token gets 401', async () => {
    const res = await request(app).get(`/api/children/${childId}/stats?week=${WEEK}`);
    expect(res.status).toBe(401);
  });
});
