# Pickle Booking — Frontend

Vue 3 + Vite + Tailwind CSS web app for booking courts (Philippines, single facility).
Players pick hours on a mobile-friendly grid, sign in with **mobile number + 6-digit PIN**, pay by
**GCash / Maya / any QR**, upload a screenshot, and get their reference number and receipts by email.
The owner checks the proof and approves bookings in the admin panel.

- Backend API: [Pickle-Booking-be](https://github.com/NELSNEAKO/Pickle-Booking-be)
- Full spec: [PLAN.md](PLAN.md)

## Screens

- **Players:** booking grid (`/`), checkout (`/checkout`: PIN sign-in/sign-up → summary → QR payment + proof),
  booking details with reference number / QR, My bookings, Account (name, email, change PIN), Forgot / reset PIN
- **Admin (`/admin`):** Dashboard, Pending approvals (with payment proof), Counter lookup, Bookings, Schedule,
  Courts, Hours & pricing, Blocks, Players (temporary PINs), Settings (payment QR codes)

## Template

Branding lives in `src/config/site.js` (app name, headline, logo, colors) and `public/logo.svg`.
Facility details (name, address, contact) are edited in Admin → Settings.

## Run locally

Start the [backend](https://github.com/NELSNEAKO/Pickle-Booking-be) first (default `http://localhost:4000`), then:

```bash
npm install
npm run dev        # http://localhost:5173 — /api is proxied to the backend
```

If the default ports are taken, copy `.env.example` to `.env` and set `VITE_PORT` and `VITE_API_PROXY`.

## Build / deploy (Vercel)

```bash
npm run build      # static files in dist/
```

`vercel.json` forwards `/api/*` to the Render backend (one domain, so the login cookie works on iPhone/Safari)
and rewrites all other paths to `index.html` for history-mode routing.
