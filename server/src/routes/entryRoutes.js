const express = require('express');
const entryController = require('../controllers/entryController');

const router = express.Router();
router.get('/:id/entries', entryController.list);
router.post('/:id/entries', entryController.create);

module.exports = router;
