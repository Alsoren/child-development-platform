const express = require('express');
const statsController = require('../controllers/statsController');
const { requireRole } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');

// Mounted under /api/children, after authenticate. Only the parent or a linked specialist; a child never.
const router = express.Router();
router.get('/:id/stats', requireRole('parent', 'specialist'), requireChildAccess(), statsController.weekly);

module.exports = router;
