# Good Hours — Service Booking Automation

A full-stack appointment booking demo with two sample business profiles: an esthetician studio and an interior decorator. It checks availability, prevents overlapping bookings, records confirmations, queues reminders, and prepares a staff brief.

## What it demonstrates

- Switch between a beauty studio and a decorating business with different service menus and durations.
- Create appointments with server-side validation and SQLite persistence.
- Prevent double-booking and overlapping service durations.
- Cancel bookings and release time slots.
- Record confirmation, reminder, cancellation, and staff preparation events.
- Optionally generate a short staff prep checklist with Gemini. The request contains only service type, category, duration, date, and start time; it never includes customer name, email, or notes.
- Importable n8n reminder scaffold at `workflows/booking-reminders.json`.

This portfolio demo does not send reminders or collect payment. It is not a production booking system; add authentication, timezone handling, a persistent hosted database, consent and retention controls, and a real messaging provider before accepting customer bookings.

## Run locally

Requires Node.js 22 or newer and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3103`. The database is created in `data/`.

To enable optional Gemini preparation briefs, add your own `GEMINI_API_KEY` to `.env`. Keep the key private and never commit `.env`.

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the server |
| GET | `/api/overview?business=esthetician` | Service menu, bookings, events, and metrics |
| POST | `/api/bookings` | Validate availability and create a booking |
| POST | `/api/bookings/:id/cancel` | Cancel a booking and free the time |

## Automation policy

The booking event creates a confirmation and reminder queue record. A separate scheduler or n8n instance must deliver reminders at the right time. Customer details are not sent to AI. The app checks conflicts server-side so two visitors cannot reserve overlapping demo appointments.

## Hosting notes

The current app is a Node server with local SQLite persistence. Before publishing on Netlify, move persistence to a hosted database and adapt the API to Netlify Functions. Do not use real customer or health information in the public demo.
