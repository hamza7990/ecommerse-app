const mongoose = require('mongoose');

// One settings document per business deployment
const settingsSchema = new mongoose.Schema({
  // ─── Business Info ────────────────────────────────────────────────────────
  businessName: { type: String, default: 'Appointly', maxlength: 100 },
  businessNameAr: { type: String, default: 'أبوينتلي' },
  businessType: {
    type: String,
    enum: ['clinic', 'gym', 'barbershop', 'spa', 'salon', 'general'],
    default: 'general',
  },
  logo: { type: String, default: null }, // URL or base64
  tagline: { type: String, default: 'Book your appointment easily', maxlength: 200 },
  taglineAr: { type: String, default: 'احجز موعدك بسهولة' },
  description: { type: String, maxlength: 1000 },
  phone: { type: String },
  email: { type: String },
  address: { type: String },
  website: { type: String },

  // ─── Branding ─────────────────────────────────────────────────────────────
  primaryColor: { type: String, default: '#6366f1' },
  secondaryColor: { type: String, default: '#8b5cf6' },
  accentColor: { type: String, default: '#f59e0b' },
  fontFamily: { type: String, default: 'Sora' },

  // ─── Working Hours ────────────────────────────────────────────────────────
  // Format: { open: "09:00", close: "18:00", isOpen: true }
  workingHours: {
    monday:    { open: { type: String, default: '09:00' }, close: { type: String, default: '18:00' }, isOpen: { type: Boolean, default: true } },
    tuesday:   { open: { type: String, default: '09:00' }, close: { type: String, default: '18:00' }, isOpen: { type: Boolean, default: true } },
    wednesday: { open: { type: String, default: '09:00' }, close: { type: String, default: '18:00' }, isOpen: { type: Boolean, default: true } },
    thursday:  { open: { type: String, default: '09:00' }, close: { type: String, default: '18:00' }, isOpen: { type: Boolean, default: true } },
    friday:    { open: { type: String, default: '09:00' }, close: { type: String, default: '18:00' }, isOpen: { type: Boolean, default: true } },
    saturday:  { open: { type: String, default: '10:00' }, close: { type: String, default: '16:00' }, isOpen: { type: Boolean, default: true } },
    sunday:    { open: { type: String, default: '10:00' }, close: { type: String, default: '14:00' }, isOpen: { type: Boolean, default: false } },
  },

  // ─── Booking Settings ─────────────────────────────────────────────────────
  slotInterval: { type: Number, default: 30 }, // minutes between slot start times
  bookingLeadTime: { type: Number, default: 60 }, // min minutes before booking is allowed
  bookingWindowDays: { type: Number, default: 30 }, // how many days ahead can be booked
  requireApproval: { type: Boolean, default: false }, // auto-confirm or require admin approval
  allowGuestBooking: { type: Boolean, default: true },
  timezone: { type: String, default: 'Africa/Cairo' },

  // ─── Notifications ────────────────────────────────────────────────────────
  emailNotifications: { type: Boolean, default: true },
  whatsappNotifications: { type: Boolean, default: false },
  whatsappNumber: { type: String, default: null },

  // ─── Localization ─────────────────────────────────────────────────────────
  defaultLanguage: { type: String, enum: ['en', 'ar'], default: 'en' },
  currency: { type: String, default: 'USD' },
  currencySymbol: { type: String, default: '$' },
  dateFormat: { type: String, default: 'MM/DD/YYYY' },

  // ─── Social Links ─────────────────────────────────────────────────────────
  socialLinks: {
    facebook:  { type: String, default: '' },
    instagram: { type: String, default: '' },
    twitter:   { type: String, default: '' },
    whatsapp:  { type: String, default: '' },
  },

  // Singleton pattern — only one settings doc should exist
  _singleton: { type: Boolean, default: true, unique: true },
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
