const entryService = require('../services/entryService');

const create = (req, res, next) => {
  try {
    const entry = entryService.createEntry(req.user, req.params.id, req.body);
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
};

const update = (req, res, next) => {
  try {
    const entry = entryService.updateEntry(req.user, req.params.id, req.params.entryId, req.body);
    res.json({ entry });
  } catch (err) {
    next(err);
  }
};

const list = (req, res, next) => {
  try {
    res.json(entryService.listEntries(req.user, req.params.id));
  } catch (err) {
    next(err);
  }
};

module.exports = { create, update, list };
