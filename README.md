# Koorakottai — Resort Website & Booking Management System

A complete, production-ready single-resort website and booking management application built strictly with the **PERN stack**:

- **PostgreSQL** — Database (with `Asia/Kolkata` timezone handling & advisory locks to prevent double-booking)
- **Prisma ORM** — Normalized schema (`prisma/schema.prisma`) with UUID PKs, enums, Decimal currency, indexes & audit logs
- **Express.js & Node.js** — REST API, JWT auth, Zod validation, Multer uploads, Helmet, CORS, rate limiting
- **React.js + Vite + Tailwind CSS** — Natural luxury resort website + protected Admin Dashboard
- **Nodemailer** — Automated HTML emails for customers & owner with delivery logging and SMTP-failure resilience
- **Demo Payment Mode** — Clean payment service abstraction ready to swap in Razorpay without rewriting booking flows

---

## Project Structure

```text
Koora_kottai_project/
├── client/                  # React + Vite + Tailwind CSS frontend
│   └── src/
│       ├── admin/           # Protected Admin Panel (/admin/*)
│       ├── components/      # Navbar, Footer, BookingSearchWidget, GalleryLightbox
│       ├── context/         # ResortContext, AuthContext
│       ├── layouts/         # PublicLayout
│       ├── pages/           # Homepage, About, Facilities, Gallery, Availability, Payment, Confirmation, MyBooking, Contact, Policies
│       ├── services/        # Axios API clients
│       └── utils/           # Formatters, status badges, icon resolver
├── server/                  # Express.js REST API
│   └── src/
│       ├── config/          # env.js, prisma.js
│       ├── controllers/     # publicController, adminAuthController, adminController
│       ├── middleware/      # auth, errorHandler, upload (Multer)
│       ├── routes/          # publicRoutes, adminRoutes
│       ├── services/        # availabilityService, pricingService, paymentService, emailService, auditService
│       ├── utils/           # IST date helpers, CSV builder, money rounding
│       └── validators/      # Zod schemas
├── prisma/
│   ├── schema.prisma        # 13 normalized PostgreSQL models
│   └── seed.js              # Seeds AdminUser, ResortSettings, 6 gallery photos, facilities, slots & sample rules
├── uploads/                 # 6 resort photographs & admin-uploaded images
├── .env.example
└── package.json
```

---

## Local Setup

### 1. Prerequisites
- **Node.js** 18+ (tested with v22)
- **PostgreSQL** 15+

### 2. Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and JWT secret:

```bash
cp .env.example .env
```

Update at minimum:
- `DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/koorakottai?schema=public"`
- `JWT_SECRET="your-long-random-secret"`
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` (used when seeding the initial owner account)
- Optional SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`). When left blank, emails are safely logged to `email_notifications` without crashing or duplicating bookings.

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Generate Prisma Client, Push Schema & Seed Database
```bash
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
```

### 5. Run Development Servers
In two terminals:
```bash
npm run dev:server   # Express API on http://localhost:5000
npm run dev:client   # React app on http://localhost:5173
```

Visit:
- **Customer Website:** `http://localhost:5173`
- **Admin Dashboard:** `http://localhost:5173/admin/login`

> **Default Seeded Admin Credentials** (override in `.env` before seeding):
> - Email: `admin@koorakottai.com`
> - Password: `ChangeMe@123`

---

## Key Features

### Public Website
- Responsive editorial homepage inspired by travel-booking UX (prominent search widget, check-in/out dates, guest selector, model tabs)
- All 6 resort photographs in `uploads/` wired into hero, about, and filterable gallery with full-screen lightbox
- Live availability calendar & slot list directly from PostgreSQL (never hardcoded)
- Server-side pricing calculation (base, weekend, holiday, custom override, extra adult/child charges, rules, discounts, taxes, advance & remaining)
- Double-booking prevention via PostgreSQL `pg_advisory_xact_lock` + atomic capacity checks + expiring temporary holds (`SlotReservation`)
- Clearly labelled **DEMO PAYMENT MODE** supporting Success, Failed, and Cancelled simulation
- Customer booking lookup (`/my-booking`) and printable confirmation (`/booking-confirmation/:reference`)
- Editable contact info, address, WhatsApp button, Google Maps embed, and policies (no fabricated contact details)

### Admin Panel (`/admin`)
- Protected with JWT + bcrypt password hashing (`ADMIN_ROLE`: `OWNER` / `ADMIN` / `STAFF`)
- Dashboard with 8 live KPIs & Recharts booking/revenue charts
- Full booking management (search, filters, confirm/reject/cancel/complete, remarks, resend email, audit trail, CSV export)
- **Availability & Opening/Closing Slots (`/admin/availability`):** color-coded 6-week multi-select calendar to open/close dates or individual slots, block for maintenance, set holiday pricing/capacity, with automatic **existing-booking warnings** before closing
- Slot template CRUD, pricing rules CRUD, customer directory (+ CSV), payment transactions (+ CSV), gallery upload/delete, facilities CRUD, resort content & settings CMS, and email/activity reports

---

## Notes on Sample Data & Assets
- **Pricing:** Seeded slot rates are clearly marked as **sample demo rates** (`isDemoPricing: true`). Update them in **Admin → Time Slots** & **Admin → Settings** before going live.
- **Photographs:** Six cohesive tropical eco-resort photographs are placed in `uploads/`. You can replace them anytime from **Admin → Gallery**.
- **Contact Details:** Phone, email, address, WhatsApp, and Google Maps URL are intentionally blank until configured in **Admin → Settings**.

---

## Production Deployment (Ubuntu VPS + Nginx + PM2)

1. Install Node.js 20+, PostgreSQL, Nginx, and PM2 on the VPS.
2. Clone the repository and configure `.env` with `NODE_ENV=production`, strong `JWT_SECRET`, production `DATABASE_URL`, `CLIENT_URL`, and SMTP credentials.
3. Run:
   ```bash
   npm run install:all
   npm run prisma:generate
   npm run prisma:push
   npm run prisma:seed
   npm run build:client
   ```
4. Start the API with PM2:
   ```bash
   pm2 start server/src/server.js --name koorakottai-api
   pm2 save
   ```
5. Nginx site config example:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       root /path/to/Koora_kottai_project/client/dist;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       location /api/ {
           proxy_pass http://127.0.0.1:5000/api/;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }

       location /uploads/ {
           alias /path/to/Koora_kottai_project/uploads/;
       }
   }
   ```
6. Enable HTTPS using Certbot (`certbot --nginx -d yourdomain.com`).
7. When ready for real payments, implement Razorpay inside `server/src/services/paymentService.js` and set `PAYMENT_MODE=RAZORPAY`.
