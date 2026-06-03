// service.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/service.controller');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth.middleware');

router.get('/', optionalAuth, ctrl.getServices);
router.get('/:id', ctrl.getService);
router.post('/', protect, adminOnly, ctrl.createService);
router.put('/:id', protect, adminOnly, ctrl.updateService);
router.delete('/:id', protect, adminOnly, ctrl.deleteService);

module.exports = router;
