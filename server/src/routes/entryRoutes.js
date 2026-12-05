const express = require('express');
const entryController = require('../controllers/entryController');

const router = express.Router();
router.get('/:id/entries', entryController.list);
router.post('/:id/entries', entryController.create);
router.put('/:id/entries/:entryId', entryController.update);

module.exports = router;
