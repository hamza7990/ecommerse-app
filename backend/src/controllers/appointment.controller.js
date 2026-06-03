const Appointment = require('../models/Appointment.model');
const Service = require('../models/Service.model');
const Settings = require('../models/Settings.model');
const { sendBookingConfirmation, sendStatusUpdate } = require('../utils/email');
const { stringify } = require('csv-stringify/sync');

// ─── Helper: add minutes to HH:MM ─────────────────────────────────────────────
const addMinutes = (time, minutes) => {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const newH = Math.floor(total / 60) % 24;
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
};

// ─── Helper: compare times ────────────────────────────────────────────────────
const timeToMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// ─── Get available time slots for a date + service ────────────────────────────
exports.getAvailableSlots = async (req, res) => {
  const { date, serviceId } = req.query;
  if (!date || !serviceId) {
    return res.status(400).json({ success: false, message: 'date and serviceId are required' });
  }

  try {
    const [service, settings] = await Promise.all([
      Service.findById(serviceId),
      Settings.findOne(),
    ]);

    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    // Get day of week
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[new Date(date).getDay()];
    const dayHours = settings?.workingHours?.[dayName];

    if (!dayHours?.isOpen) {
      return res.json({ success: true, slots: [], message: 'Business is closed on this day' });
    }

    const slotInterval = settings?.slotInterval || 30;
    const totalDuration = service.duration + (service.bufferTime || 0);

    // Get existing bookings for that date + service
    const existingBookings = await Appointment.find({
      date,
      service: serviceId,
      status: { $nin: ['cancelled'] },
    }).select('startTime endTime');

    // Generate slots
    const slots = [];
    let current = dayHours.open;
    const closeTime = dayHours.close;
    const now = new Date();
    const isToday = date === now.toISOString().split('T')[0];
    const leadTimeMinutes = settings?.bookingLeadTime || 60;
    const nowMinutes = isToday ? (now.getHours() * 60 + now.getMinutes() + leadTimeMinutes) : 0;

    while (true) {
      const slotEnd = addMinutes(current, totalDuration);
      if (timeToMinutes(slotEnd) > timeToMinutes(closeTime)) break;
      if (timeToMinutes(current) >= timeToMinutes(closeTime)) break;

      // Skip slots too soon (today only)
      const isTooSoon = isToday && timeToMinutes(current) < nowMinutes;

      // Check for overlapping bookings
      const isBooked = existingBookings.some(b => {
        const bStart = timeToMinutes(b.startTime);
        const bEnd = timeToMinutes(b.endTime);
        const sStart = timeToMinutes(current);
        const sEnd = timeToMinutes(slotEnd);
        return sStart < bEnd && sEnd > bStart;
      });

      slots.push({
        startTime: current,
        endTime: addMinutes(current, service.duration), // endTime without buffer
        available: !isBooked && !isTooSoon,
      });

      current = addMinutes(current, slotInterval);
    }

    res.json({ success: true, slots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Create appointment ────────────────────────────────────────────────────────
exports.createAppointment = async (req, res) => {
  const {
    serviceId, date, startTime,
    guestName, guestEmail, guestPhone, customerNote,
  } = req.body;

  try {
    const [service, settings] = await Promise.all([
      Service.findById(serviceId),
      Settings.findOne(),
    ]);

    if (!service || !service.isActive) {
      return res.status(404).json({ success: false, message: 'Service not found or inactive' });
    }

    const endTime = addMinutes(startTime, service.duration);

    // Double-booking check
    const conflict = await Appointment.findOne({
      date,
      service: serviceId,
      status: { $nin: ['cancelled'] },
      $or: [
        { startTime: { $lt: endTime, $gte: startTime } },
        { endTime: { $gt: startTime, $lte: endTime } },
        { startTime: { $lte: startTime }, endTime: { $gte: endTime } },
      ],
    });

    if (conflict) {
      return res.status(409).json({ success: false, message: 'This slot is no longer available' });
    }

    const appointmentData = {
      service: serviceId,
      date,
      startTime,
      endTime,
      customerNote,
      status: settings?.requireApproval ? 'pending' : 'confirmed',
    };

    // Attach user or guest
    if (req.user) {
      appointmentData.customer = req.user._id;
    } else {
      if (!guestName || !guestEmail) {
        return res.status(400).json({ success: false, message: 'Guest name and email are required' });
      }
      appointmentData.guestName = guestName;
      appointmentData.guestEmail = guestEmail;
      appointmentData.guestPhone = guestPhone;
    }

    const appointment = await Appointment.create(appointmentData);
    await appointment.populate('service');
    if (appointment.customer) await appointment.populate('customer');

    // Send confirmation email
    const emailTo = appointment.customer?.email || appointment.guestEmail;
    const nameFor = appointment.customer?.name || appointment.guestName;
    if (emailTo) {
      sendBookingConfirmation(emailTo, nameFor, appointment, service, settings).catch(console.error);
    }

    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get appointments (admin: all; customer: own) ─────────────────────────────
exports.getAppointments = async (req, res) => {
  const {
    status, date, dateFrom, dateTo, serviceId, search,
    page = 1, limit = 20, sort = '-createdAt',
  } = req.query;

  const filter = {};

  // Non-admins only see their own
  if (req.user.role !== 'admin') {
    filter.customer = req.user._id;
  }

  if (status) filter.status = status;
  if (serviceId) filter.service = serviceId;
  if (date) filter.date = date;
  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) filter.date.$gte = dateFrom;
    if (dateTo) filter.date.$lte = dateTo;
  }

  if (search) {
    filter.$or = [
      { guestName: { $regex: search, $options: 'i' } },
      { guestEmail: { $regex: search, $options: 'i' } },
      { confirmationCode: { $regex: search, $options: 'i' } },
    ];
  }

  try {
    const skip = (Number(page) - 1) * Number(limit);
    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate('service', 'name nameAr duration price color')
        .populate('customer', 'name email phone')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      Appointment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: appointments,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get single appointment ────────────────────────────────────────────────────
exports.getAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('service')
      .populate('customer', 'name email phone');

    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    // Customers can only view their own
    if (req.user.role !== 'admin' && String(appointment.customer?._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Update appointment status (admin) ────────────────────────────────────────
exports.updateAppointmentStatus = async (req, res) => {
  const { status, adminNote } = req.body;
  const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'no-show'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('service', 'name duration')
      .populate('customer', 'name email');

    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    appointment.statusHistory.push({ status, changedBy: req.user._id, note: adminNote });
    appointment.status = status;
    if (adminNote) appointment.adminNote = adminNote;

    await appointment.save();

    // Send notification email
    const emailTo = appointment.customer?.email || appointment.guestEmail;
    const nameFor = appointment.customer?.name || appointment.guestName;
    if (emailTo) {
      sendStatusUpdate(emailTo, nameFor, appointment).catch(console.error);
    }

    res.json({ success: true, data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Cancel own appointment (customer) ────────────────────────────────────────
exports.cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    if (String(appointment.customer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (['cancelled', 'completed'].includes(appointment.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel this appointment' });
    }

    appointment.status = 'cancelled';
    appointment.statusHistory.push({ status: 'cancelled', changedBy: req.user._id, note: 'Cancelled by customer' });
    await appointment.save();

    res.json({ success: true, data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Export bookings as CSV (admin) ───────────────────────────────────────────
exports.exportCSV = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('service', 'name price')
      .populate('customer', 'name email phone')
      .sort('-date');

    const rows = appointments.map(a => ({
      'Confirmation Code': a.confirmationCode,
      'Customer Name': a.customer?.name || a.guestName || 'Guest',
      'Customer Email': a.customer?.email || a.guestEmail || '',
      'Customer Phone': a.customer?.phone || a.guestPhone || '',
      'Service': a.service?.name || '',
      'Date': a.date,
      'Start Time': a.startTime,
      'End Time': a.endTime,
      'Status': a.status,
      'Price': a.service?.price || 0,
      'Booked At': a.createdAt.toISOString(),
    }));

    const csv = stringify(rows, { header: true });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=appointments-${Date.now()}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get appointment by confirmation code (public) ────────────────────────────
exports.getByConfirmationCode = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({ confirmationCode: req.params.code })
      .populate('service', 'name duration price')
      .populate('customer', 'name email');
    if (!appointment) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: appointment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
