const express = require('express');
const router = express.Router();
const { getOverview } = require('../controllers/analytics.controller');
const { protect, adminOnly } = require('../middleware/auth.middleware');

router.get('/overview', protect, adminOnly, getOverview);

module.exports = router;
