const Appointment = require('../models/Appointment.model');
const Service = require('../models/Service.model');
const User = require('../models/User.model');

// ─── Dashboard overview analytics ─────────────────────────────────────────────
exports.getOverview = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = today.substring(0, 7); // YYYY-MM

    const [
      totalAppointments,
      todayAppointments,
      pendingCount,
      confirmedCount,
      cancelledCount,
      completedCount,
      totalCustomers,
      totalServices,
      recentBookings,
    ] = await Promise.all([
      Appointment.countDocuments(),
      Appointment.countDocuments({ date: today }),
      Appointment.countDocuments({ status: 'pending' }),
      Appointment.countDocuments({ status: 'confirmed' }),
      Appointment.countDocuments({ status: 'cancelled' }),
      Appointment.countDocuments({ status: 'completed' }),
      User.countDocuments({ role: 'customer' }),
      Service.countDocuments({ isActive: true }),
      Appointment.find({ date: today })
        .populate('service', 'name color')
        .populate('customer', 'name email')
        .sort('startTime')
        .limit(10),
    ]);

    // Monthly revenue (from completed appointments)
    const monthlyCompleted = await Appointment.find({
      date: { $gte: thisMonth + '-01' },
      status: 'completed',
    }).populate('service', 'price');

    const monthlyRevenue = monthlyCompleted.reduce((sum, a) => sum + (a.service?.price || 0), 0);

    // Last 7 days booking trend
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const count = await Appointment.countDocuments({ date: dateStr });
      trend.push({ date: dateStr, count });
    }

    // Top services by booking count
    const topServices = await Appointment.aggregate([
      { $group: { _id: '$service', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
      { $unwind: '$service' },
      { $project: { 'service.name': 1, 'service.color': 1, count: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalAppointments,
          todayAppointments,
          pendingCount,
          confirmedCount,
          cancelledCount,
          completedCount,
          totalCustomers,
          totalServices,
          monthlyRevenue,
        },
        trend,
        topServices,
        todaySchedule: recentBookings,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
