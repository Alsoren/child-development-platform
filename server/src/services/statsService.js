const tasksRepository = require('../repositories/tasksRepository');
const { DEVELOPMENT_AREAS } = require('./taskService');
const { weekRange } = require('../utils/dates');
const HttpError = require('../utils/httpError');

// US-M7-01: the share of the week's tasks that are done, as a whole percentage (3 of 5 gives 60).
// Computed by application code, never by the AI. A week with no tasks has no rate (null), so the
// screen can say that there are no tasks instead of showing 0%.
function completionRate(tasks) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  return { total, done, rate: total === 0 ? null : Math.round((done / total) * 100) };
}

// US-M7-02: the same rate for each development area that has tasks in the week, in the fixed
// area order. Areas without tasks are left out, so no area shows a meaningless 0%.
function ratesByArea(tasks) {
  return DEVELOPMENT_AREAS
    .map((area) => ({ area, ...completionRate(tasks.filter((t) => t.development_area === area)) }))
    .filter((a) => a.total > 0);
}

// The statistics of the Monday to Sunday week that contains `week` (today if it is not given).
// The route has already checked the role and the current access to the child.
function getWeeklyStats(childId, week) {
  const range = weekRange(week);
  if (!range) throw new HttpError(400, 'Week must be a date (YYYY-MM-DD).');

  const tasks = tasksRepository.findDueInRange(childId, range.weekStart, range.nextWeekStart);
  return { weekStart: range.weekStart, weekEnd: range.weekEnd, ...completionRate(tasks), byArea: ratesByArea(tasks) };
}

module.exports = { completionRate, ratesByArea, getWeeklyStats };
