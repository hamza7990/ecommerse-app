const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Service name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  nameAr: {
    type: String,
    trim: true,
    maxlength: [100, 'Arabic name cannot exceed 100 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  descriptionAr: {
    type: String,
    trim: true,
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Duration is required'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [480, 'Duration cannot exceed 8 hours'],
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  currency: {
    type: String,
    default: 'USD',
    maxlength: 3,
  },
  color: {
    type: String,
    default: '#6366f1', // Used in calendar view
    match: [/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code'],
  },
  icon: {
    type: String,
    default: 'scissors', // Lucide icon name
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  category: {
    type: String,
    trim: true,
    default: 'General',
  },
  maxBookingsPerSlot: {
    type: Number,
    default: 1, // 1 = one person per slot; increase for group sessions
    min: 1,
  },
  bufferTime: {
    type: Number,
    default: 0, // minutes added after service ends (cleanup time)
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

// Index for faster queries
serviceSchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('Service', serviceSchema);
