const express = require('express');
const documentController = require('../controllers/documentController');
const { parseUpload } = require('../middleware/upload');

const router = express.Router();
router.get('/:id/documents', documentController.list);
router.post('/:id/documents', documentController.guard, parseUpload, documentController.create);
router.get('/:id/documents/:docId/download', documentController.download);

module.exports = router;
