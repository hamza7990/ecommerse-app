const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/appointment.controller');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth.middleware');

// Public
router.get('/slots', ctrl.getAvailableSlots);
router.get('/confirm/:code', ctrl.getByConfirmationCode);

// Customer + Guest booking
router.post('/', optionalAuth, ctrl.createAppointment);

// Authenticated
router.get('/', protect, ctrl.getAppointments);
router.get('/export', protect, adminOnly, ctrl.exportCSV);
router.get('/:id', protect, ctrl.getAppointment);
router.put('/:id/cancel', protect, ctrl.cancelAppointment);

// Admin only
router.put('/:id/status', protect, adminOnly, ctrl.updateAppointmentStatus);

module.exports = router;
