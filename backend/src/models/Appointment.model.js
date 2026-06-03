const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  // ─── Booking info ──────────────────────────────────────────────────────────
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // null = guest booking
  },
  // Guest booking fields (when not logged in)
  guestName: { type: String, trim: true },
  guestEmail: { type: String, trim: true, lowercase: true },
  guestPhone: { type: String, trim: true },

  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: [true, 'Service is required'],
  },

  // ─── Time ─────────────────────────────────────────────────────────────────
  date: {
    type: String, // ISO date string YYYY-MM-DD — timezone-safe
    required: [true, 'Date is required'],
  },
  startTime: {
    type: String, // HH:MM (24h)
    required: [true, 'Start time is required'],
  },
  endTime: {
    type: String, // HH:MM (24h) — computed from service duration
    required: [true, 'End time is required'],
  },

  // ─── Status ───────────────────────────────────────────────────────────────
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show'],
    default: 'pending',
  },
  statusHistory: [{
    status: String,
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
  }],

  // ─── Notes ────────────────────────────────────────────────────────────────
  customerNote: {
    type: String,
    maxlength: [500, 'Note cannot exceed 500 characters'],
  },
  adminNote: {
    type: String,
    maxlength: [500, 'Admin note cannot exceed 500 characters'],
  },

  // ─── Confirmation ─────────────────────────────────────────────────────────
  confirmationCode: {
    type: String,
  },

  // ─── Notifications ────────────────────────────────────────────────────────
  notificationSent: {
    email: { type: Boolean, default: false },
    whatsapp: { type: Boolean, default: false },
  },
}, { timestamps: true });

// ─── Auto-generate confirmation code ──────────────────────────────────────────
appointmentSchema.pre('save', function (next) {
  if (!this.confirmationCode) {
    this.confirmationCode = 'APT-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  next();
});

// ─── Indexes for performance ──────────────────────────────────────────────────
appointmentSchema.index({ date: 1, startTime: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ customer: 1 });
appointmentSchema.index({ service: 1, date: 1 });
appointmentSchema.index({ confirmationCode: 1 }, { unique: true });

// ─── Virtual: display name (customer or guest) ────────────────────────────────
appointmentSchema.virtual('displayName').get(function () {
  return this.customer?.name || this.guestName || 'Guest';
});

module.exports = mongoose.model('Appointment', appointmentSchema);
