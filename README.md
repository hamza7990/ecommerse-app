# 📅 Appointly — Scalable Appointment Booking System

A production-ready, white-label appointment booking platform for clinics, barbershops, gyms, spas, and any service business. Deploy once, configure per client — no code changes needed between clients.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set MONGODB_URI, JWT_SECRET, and optionally email settings
npm run seed      # Loads sample data + creates admin account
npm run dev       # Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev       # Runs on http://localhost:5173
```

### Demo Credentials
| Role     | Email                   | Password  |
|----------|-------------------------|-----------|
| Admin    | admin@appointly.com     | admin123  |
| Customer | ahmed@example.com       | pass123   |

---

## 🧩 Features

### Customer Side
- Landing page — business info, services, hours, contact, social links
- 5-step booking wizard: Service → Date (calendar) → Time slots → Details → Summary
- Real-time availability (no double bookings, respects working hours)
- Guest booking (no account required)
- Confirmation page with unique code (e.g. `APT-X7K2M1`)
- My Bookings — view history, cancel upcoming appointments
- Email confirmation on booking + status change

### Admin Dashboard
- **Overview** — stats grid, 7-day bookings chart, top services, today's schedule
- **Appointments** — searchable/filterable table, status updates, admin notes
- **Calendar** — month grid with color-coded bookings, day detail panel
- **Services** — full CRUD with color, duration, buffer time, Arabic name
- **Customers** — list with search, activate/deactivate
- **Settings** — 5-tab panel: Business Info, Branding, Working Hours, Booking Config, Social Links
- **CSV Export** — download all bookings

### System Features
- Dark mode (persisted to localStorage)
- EN / AR language toggle (full translations)
- Dynamic CSS variables — colors apply instantly from settings
- JWT authentication with role-based access (customer / admin)
- Rate limiting, Helmet.js security headers
- Mobile-first responsive design

---

## 📁 Project Structure

```
appointly/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js                    # Express app setup
│       ├── server.js                 # Entry point
│       ├── config/database.js        # MongoDB connection
│       ├── controllers/
│       │   ├── analytics.controller.js
│       │   ├── appointment.controller.js
│       │   ├── auth.controller.js
│       │   ├── service.controller.js
│       │   └── settings.controller.js
│       ├── middleware/auth.middleware.js
│       ├── models/
│       │   ├── Appointment.model.js
│       │   ├── Service.model.js
│       │   ├── Settings.model.js
│       │   └── User.model.js
│       ├── routes/
│       │   ├── analytics.routes.js
│       │   ├── appointment.routes.js
│       │   ├── auth.routes.js
│       │   ├── service.routes.js
│       │   ├── settings.routes.js
│       │   └── user.routes.js
│       └── utils/
│           ├── email.js              # Nodemailer HTML templates
│           └── seed.js               # Sample data script
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx                   # Router + providers
        ├── main.jsx
        ├── index.css                 # Tailwind + CSS variables + components
        ├── components/
        │   ├── admin/AdminLayout.jsx # Sidebar navigation
        │   └── common/
        │       ├── Navbar.jsx
        │       └── index.jsx         # StatusBadge, Spinner, Modal, StatCard, EmptyState
        ├── context/
        │   ├── AuthContext.jsx       # JWT auth state
        │   ├── SettingsContext.jsx   # Business settings + CSS var injection
        │   └── ThemeContext.jsx      # Dark/light mode
        ├── i18n/i18n.js              # English + Arabic translations
        ├── pages/
        │   ├── AuthPages.jsx         # Login + Register
        │   ├── admin/
        │   │   ├── AdminDashboard.jsx
        │   │   ├── AdminAppointments.jsx
        │   │   ├── AdminCalendar.jsx
        │   │   ├── AdminServices.jsx
        │   │   ├── AdminCustomers.jsx
        │   │   └── AdminSettings.jsx
        │   └── customer/
        │       ├── LandingPage.jsx
        │       ├── BookingPage.jsx
        │       ├── BookingConfirm.jsx
        │       └── MyBookingsPage.jsx
        └── utils/
            ├── api.js                # Axios instance with JWT interceptor
            └── helpers.js            # Utility functions
```

---

## 🌐 API Reference

### Auth  `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`

### Services
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/services | Public |
| POST | /api/services | Admin |
| PUT | /api/services/:id | Admin |
| DELETE | /api/services/:id | Admin |

### Appointments
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/appointments/slots?date=&serviceId= | Public |
| GET | /api/appointments/confirm/:code | Public |
| POST | /api/appointments | Public (guest OK) |
| GET | /api/appointments | Auth (own / all for admin) |
| PUT | /api/appointments/:id/status | Admin |
| PUT | /api/appointments/:id/cancel | Customer (own) |
| GET | /api/appointments/export | Admin (CSV) |

### Settings  `GET /api/settings` (public) · `PUT /api/settings` (admin)
### Analytics  `GET /api/analytics/overview` (admin)

---

## 🎨 Rebranding for a New Client

1. Deploy a fresh instance with its own MongoDB database
2. Run `npm run seed` to initialize defaults
3. Log in as admin → `/admin/settings`
4. Set: business name, type, colors, logo URL, working hours, booking rules
5. Add services via `/admin/services`
6. Done — no code changes needed

### CSS Variable Theming
Settings colors are applied at runtime via CSS custom properties:
```css
--color-primary      /* Main CTA color */
--color-secondary    /* Gradients, hover states */
--color-accent       /* Highlights */
```

---

## 🔒 Security Highlights
- Passwords: bcryptjs cost factor 12
- Auth: JWT HS256, configurable expiry
- Headers: Helmet.js (HSTS, CSP, X-Frame-Options, etc.)
- Rate limiting: 100 req/15min per IP on all `/api` routes
- RBAC: middleware-enforced `customer` / `admin` roles
- Validation: express-validator on all POST routes
- Passwords never returned in any API response

---

## 📧 Email Setup (Optional)
In `.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="Your Business <noreply@yourdomain.com>"
```
If not configured, email is silently skipped and bookings still work normally.

---

## 🚢 Deployment

### Backend (Railway, Render, Fly.io, EC2)
```bash
npm start
# Set NODE_ENV=production
```

### Frontend (Vercel, Netlify, S3+CloudFront)
```bash
npm run build
# Deploy dist/ folder
```

### Database
MongoDB Atlas free tier works perfectly for a single client deployment.

---

## 📄 License
MIT — build, customize, and sell to clients freely.
