require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Service = require('../models/Service.model');
const Appointment = require('../models/Appointment.model');
const Settings = require('../models/Settings.model');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🔗 Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany(),
    Service.deleteMany(),
    Appointment.deleteMany(),
    Settings.deleteMany(),
  ]);
  console.log('🗑  Cleared existing data');

  // ─── Create admin ──────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@appointly.com',
    password: 'admin123',
    role: 'admin',
    phone: '+20 100 000 0000',
  });

  // ─── Create sample customers ───────────────────────────────────────────────
  const customers = await User.insertMany([
    { name: 'Ahmed Hassan', email: 'ahmed@example.com', password: await bcrypt.hash('pass123', 12), phone: '+20 100 111 1111', role: 'customer' },
    { name: 'Sara Ali', email: 'sara@example.com', password: await bcrypt.hash('pass123', 12), phone: '+20 100 222 2222', role: 'customer' },
    { name: 'Omar Khaled', email: 'omar@example.com', password: await bcrypt.hash('pass123', 12), phone: '+20 100 333 3333', role: 'customer' },
  ]);

  // ─── Create settings ───────────────────────────────────────────────────────
  await Settings.create({
    businessName: 'Elite Barbershop',
    businessNameAr: 'حلاقة النخبة',
    businessType: 'barbershop',
    tagline: 'Look Sharp, Feel Sharp',
    taglineAr: 'ابدو أنيقاً، اشعر بالأناقة',
    description: 'Premium grooming services in the heart of the city. Walk in or book an appointment.',
    phone: '+20 100 000 0000',
    email: 'hello@elitebarbershop.com',
    address: '123 Main Street, Cairo, Egypt',
    primaryColor: '#18181b',
    secondaryColor: '#27272a',
    accentColor: '#f59e0b',
    requireApproval: false,
    allowGuestBooking: true,
    currency: 'EGP',
    currencySymbol: 'EGP ',
    slotInterval: 30,
    bookingLeadTime: 30,
    defaultLanguage: 'en',
    timezone: 'Africa/Cairo',
    workingHours: {
      monday:    { open: '09:00', close: '21:00', isOpen: true },
      tuesday:   { open: '09:00', close: '21:00', isOpen: true },
      wednesday: { open: '09:00', close: '21:00', isOpen: true },
      thursday:  { open: '09:00', close: '21:00', isOpen: true },
      friday:    { open: '14:00', close: '22:00', isOpen: true },
      saturday:  { open: '09:00', close: '22:00', isOpen: true },
      sunday:    { open: '10:00', close: '18:00', isOpen: false },
    },
    socialLinks: {
      instagram: 'https://instagram.com/elitebarbershop',
      facebook: 'https://facebook.com/elitebarbershop',
      whatsapp: 'https://wa.me/201000000000',
    },
  });

  // ─── Create services ───────────────────────────────────────────────────────
  const services = await Service.insertMany([
    { name: 'Classic Haircut', nameAr: 'قصة شعر كلاسيكية', description: 'Clean and precise haircut tailored to your style', duration: 30, price: 150, color: '#6366f1', icon: 'scissors', category: 'Hair', sortOrder: 1 },
    { name: 'Beard Trim & Shape', nameAr: 'تشذيب وتشكيل اللحية', description: 'Expert beard grooming and shaping', duration: 20, price: 80, color: '#8b5cf6', icon: 'user', category: 'Beard', sortOrder: 2 },
    { name: 'Haircut + Beard', nameAr: 'قصة شعر + لحية', description: 'Complete grooming package', duration: 45, price: 200, color: '#f59e0b', icon: 'star', category: 'Packages', sortOrder: 3 },
    { name: 'Hair Wash & Dry', nameAr: 'غسيل وتجفيف الشعر', description: 'Relaxing hair wash with blow dry', duration: 25, price: 60, color: '#06b6d4', icon: 'droplets', category: 'Hair', sortOrder: 4 },
    { name: 'Hot Towel Shave', nameAr: 'حلاقة بالمنشفة الساخنة', description: 'Traditional hot towel straight razor shave', duration: 40, price: 120, color: '#10b981', icon: 'flame', category: 'Shave', sortOrder: 5 },
    { name: 'Kids Haircut', nameAr: 'قصة شعر أطفال', description: 'Gentle haircut for children under 12', duration: 20, price: 80, color: '#ec4899', icon: 'heart', category: 'Hair', sortOrder: 6 },
  ]);

  // ─── Create sample appointments ────────────────────────────────────────────
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  await Appointment.insertMany([
    {
      customer: customers[0]._id,
      service: services[0]._id,
      date: today,
      startTime: '10:00',
      endTime: '10:30',
      status: 'confirmed',
      confirmationCode: 'APT-TODAY1',
    },
    {
      customer: customers[1]._id,
      service: services[2]._id,
      date: today,
      startTime: '11:00',
      endTime: '11:45',
      status: 'pending',
      confirmationCode: 'APT-TODAY2',
    },
    {
      guestName: 'Youssef Mohsen',
      guestEmail: 'youssef@example.com',
      guestPhone: '+20 100 444 4444',
      service: services[1]._id,
      date: today,
      startTime: '14:00',
      endTime: '14:20',
      status: 'confirmed',
      confirmationCode: 'APT-TODAY3',
    },
    {
      customer: customers[2]._id,
      service: services[4]._id,
      date: tomorrow,
      startTime: '10:00',
      endTime: '10:40',
      status: 'confirmed',
      confirmationCode: 'APT-TMRW1',
    },
    {
      customer: customers[0]._id,
      service: services[0]._id,
      date: yesterday,
      startTime: '09:00',
      endTime: '09:30',
      status: 'completed',
      confirmationCode: 'APT-YEST1',
    },
    {
      customer: customers[1]._id,
      service: services[3]._id,
      date: yesterday,
      startTime: '15:00',
      endTime: '15:25',
      status: 'cancelled',
      confirmationCode: 'APT-YEST2',
    },
  ]);

  console.log('✅ Seed complete!');
  console.log('\n📋 Credentials:');
  console.log('  Admin:    admin@appointly.com / admin123');
  console.log('  Customer: ahmed@example.com / pass123');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
