const nodemailer = require('nodemailer');

// ─── Transporter ──────────────────────────────────────────────────────────────
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// ─── Email template wrapper ───────────────────────────────────────────────────
const emailTemplate = (title, content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f4f4f5; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px; color: #fff; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .body { padding: 32px; color: #374151; }
    .detail-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #f3f4f6; }
    .label { font-weight: 600; color: #6b7280; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .badge-confirmed { background: #d1fae5; color: #065f46; }
    .badge-pending { background: #fef3c7; color: #92400e; }
    .badge-cancelled { background: #fee2e2; color: #991b1b; }
    .footer { background: #f9fafb; padding: 20px; text-align: center; color: #9ca3af; font-size: 12px; }
    .code-box { background: #f3f4f6; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0; }
    .code { font-size: 24px; font-weight: 700; letter-spacing: 4px; color: #6366f1; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>📅 Appointly</h1><p style="margin:8px 0 0;opacity:0.9">${title}</p></div>
    <div class="body">${content}</div>
    <div class="footer">© ${new Date().getFullYear()} Appointly · Automated email, please do not reply.</div>
  </div>
</body>
</html>
`;

// ─── Send booking confirmation ─────────────────────────────────────────────────
exports.sendBookingConfirmation = async (email, name, appointment, service, settings) => {
  if (!process.env.EMAIL_USER) return; // Skip if email not configured

  const statusClass = `badge-${appointment.status}`;
  const content = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>Your appointment has been <strong>${appointment.status === 'confirmed' ? 'confirmed ✅' : 'received and is pending approval ⏳'}</strong>.</p>
    <div class="code-box">
      <p style="margin:0 0 8px;color:#6b7280;font-size:13px">Confirmation Code</p>
      <div class="code">${appointment.confirmationCode}</div>
    </div>
    <div>
      <div class="detail-row"><span class="label">Service</span><span>${service.name}</span></div>
      <div class="detail-row"><span class="label">Date</span><span>${appointment.date}</span></div>
      <div class="detail-row"><span class="label">Time</span><span>${appointment.startTime} – ${appointment.endTime}</span></div>
      <div class="detail-row"><span class="label">Duration</span><span>${service.duration} min</span></div>
      <div class="detail-row"><span class="label">Price</span><span>${settings?.currencySymbol || '$'}${service.price}</span></div>
      <div class="detail-row"><span class="label">Status</span><span class="badge ${statusClass}">${appointment.status}</span></div>
    </div>
    <p style="margin-top:24px;color:#6b7280;font-size:14px">Need to cancel? Contact us with your confirmation code.</p>
  `;

  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Appointly <noreply@appointly.com>',
    to: email,
    subject: `Appointment ${appointment.status === 'confirmed' ? 'Confirmed' : 'Received'} – ${appointment.confirmationCode}`,
    html: emailTemplate('Appointment Notification', content),
  });
};

// ─── Send status update ────────────────────────────────────────────────────────
exports.sendStatusUpdate = async (email, name, appointment) => {
  if (!process.env.EMAIL_USER) return;

  const messages = {
    confirmed: 'Your appointment has been confirmed! ✅',
    cancelled: 'Your appointment has been cancelled.',
    completed: 'Your appointment has been marked as completed. Thank you!',
    'no-show': 'You were marked as no-show for your appointment.',
  };

  const content = `
    <p>Hello <strong>${name}</strong>,</p>
    <p>${messages[appointment.status] || 'Your appointment status has been updated.'}</p>
    <div class="detail-row"><span class="label">Code</span><span>${appointment.confirmationCode}</span></div>
    <div class="detail-row"><span class="label">Date</span><span>${appointment.date}</span></div>
    <div class="detail-row"><span class="label">Time</span><span>${appointment.startTime} – ${appointment.endTime}</span></div>
    <div class="detail-row"><span class="label">New Status</span><span class="badge badge-${appointment.status}">${appointment.status}</span></div>
    ${appointment.adminNote ? `<p style="margin-top:16px"><strong>Admin note:</strong> ${appointment.adminNote}</p>` : ''}
  `;

  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Appointly <noreply@appointly.com>',
    to: email,
    subject: `Appointment ${appointment.status} – ${appointment.confirmationCode}`,
    html: emailTemplate('Appointment Update', content),
  });
};
