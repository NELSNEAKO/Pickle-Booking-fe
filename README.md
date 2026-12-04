# Pickle Booking — Frontend

Vue 3 + Vite + Tailwind CSS web app for booking pickleball courts (Philippines, single facility).
Players pick hours on a mobile-friendly grid, sign in with an SMS code and get a reference number;
the owner approves bookings in the admin panel. Players pay at the venue.

- Backend API: [Pickle-Booking-be](https://github.com/NELSNEAKO/Pickle-Booking-be)
- Full spec: [PLAN.md](PLAN.md)

## Screens

- **Players:** booking grid (`/`), phone + SMS code login, booking details with reference number / QR, My bookings
- **Admin (`/admin`):** Dashboard, Pending approvals, Counter lookup, Bookings, Schedule, Courts,
  Hours & pricing, Blocks, Players, Settings

## Run locally

Start the [backend](https://github.com/NELSNEAKO/Pickle-Booking-be) first (default `http://localhost:4000`), then:

```bash
npm install
npm run dev        # http://localhost:5173 — /api is proxied to the backend
```

If the default ports are taken, copy `.env.example` to `.env` and set `VITE_PORT` and `VITE_API_PROXY`.

## Build / deploy

```bash
npm run build      # static files in dist/
```

- Set `VITE_API_URL` to the API base URL (e.g. `https://api.example.ph/api`), or keep `/api` and proxy it
  to the backend from your host so the login cookie stays on one domain (needed for iPhone/Safari).
- `vercel.json` rewrites all paths to `index.html` for history-mode routing.
