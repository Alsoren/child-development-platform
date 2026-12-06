const statsService = require('../services/statsService');

const weekly = (req, res, next) => {
  try {
    res.json(statsService.getWeeklyStats(req.childId, req.query.week));
  } catch (err) {
    next(err);
  }
};

module.exports = { weekly };
