# Good Hours — Service Booking Automation

- **Component:** Service booking demo for an esthetician and decorator
- **Owner:** Olabobola Omofolawe Isaac
- **Live website:** [Open the Good Hours demo](https://service-booking-automation.netlify.app/)
- **GitHub repository:** [service-booking-automation](https://github.com/Omofolawe20/service-booking-automation)
- **Status:** Public demo deployed on Netlify; pushes to `main` trigger new deployments
- **Storage:** Netlify Functions + Netlify Blobs when hosted; Express + SQLite when run locally
- **Access model:** Public booking form, API and schedule dashboard. Hosted demo appointments are visible to site visitors.

Good Hours demonstrates appointment booking across two sample businesses: an esthetician studio and an interior decorator. It validates service length, checks existing appointments for overlaps, creates a demo booking and records confirmation, reminder and preparation events. It does not take payments or send messages.

> Use fictional customer details only. The hosted API discards submitted names and email addresses before saving bookings. Business type, service, appointment date/time, status and preparation notes remain in the shared public demo state and can be seen by visitors. Do not enter real appointments or confidential customer information.

---

## Contents

1. [What the demo covers](#1-what-the-demo-covers)
2. [How the hosted app works](#2-how-the-hosted-app-works)
3. [Booking workflow and availability rules](#3-booking-workflow-and-availability-rules)
4. [API routes](#4-api-routes)
5. [AI behaviour](#5-ai-behaviour)
6. [How it was built](#6-how-it-was-built)
7. [Run it locally](#7-run-it-locally)
8. [Deployment and configuration](#8-deployment-and-configuration)
9. [Data boundaries and known gaps](#9-data-boundaries-and-known-gaps)
10. [Files](#10-files)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. What the demo covers

- Switch between the esthetician and decorator profiles, each with its own sample services.
- Select a service and request a date/time slot.
- Validate date, time, business, contact format and service on the server.
- Check a booking's full duration against existing appointments for the same business and date.
- Create a booking and record queued confirmation, reminder and staff preparation events.
- Cancel an appointment, mark its reminder inactive and release the slot in the demo state.
- Import the n8n scaffold at `workflows/booking-reminders.json`.

## 2. How the hosted app works

```mermaid
flowchart LR
  Visitor[Booking visitor] --> UI[Service selector, booking form and schedule]
  UI -->|JSON requests| Fn[Netlify Function: api]
  Fn -->|read and write demo state| Blobs[(Netlify Blobs)]
  Blobs --> Fn
  Fn --> UI
```

The static site is in `public/`. A Netlify Function handles `/api/*` and stores bookings and event records in Netlify Blobs. The public schedule reads the same state. There is no staff authentication, and appointment records are visible to visitors.

## 3. Booking workflow and availability rules

1. The browser submits business, service ID, customer fields, date and start time.
2. The API checks the date is valid and not in the past; it also checks the service belongs to the selected business.
3. Start times must be on a 30-minute boundary from 09:00 through 16:00, and the service must finish by 17:00.
4. The API compares the requested interval against confirmed bookings for the same business and date. It returns a conflict response if intervals overlap.
5. On success, the API saves a generic demo customer label, a rules-based preparation brief and queued workflow events. Submitted name and email are not retained by the hosted function.
6. Cancelling a booking changes its status and records cancellation/reminder events, making the time available again.

The hosted state is stored as a JSON object. Netlify Blobs does not provide transactional locking, so simultaneous submissions for the same slot can race and both may appear accepted. Do not rely on this demo for real appointment availability.

## 4. API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Function health check |
| GET | `/api/overview?business=esthetician` | Services, bookings, events and metrics for a business |
| POST | `/api/bookings` | Validate availability and create a demo booking |
| POST | `/api/bookings/:id/cancel` | Cancel a booking and release its time in the demo state |

The same API routes are implemented by the local `server.js` and the hosted `netlify/functions/api.mjs`; their storage and privacy behaviour differ as described below.

## 5. AI behaviour

The deployed site uses a rules-based preparation brief and does not call Gemini. The local Express version can optionally call Gemini when `GEMINI_API_KEY` is configured. That local request contains the service, category, duration, business, date and start time; it excludes customer name, email and notes. The generated brief is advisory and never sends a customer message.

## 6. How it was built

1. Created a responsive service catalogue, business switcher, booking form and schedule dashboard in HTML.
2. Styled the two sample business profiles and responsive layouts with CSS.
3. Added browser JavaScript to load services and schedule data, submit bookings, handle cancellations and update the interface.
4. Implemented local Express and SQLite routes for validation, overlap detection and event recording.
5. Added a Netlify Function with persistent hosted demo state, generic customer labels and rules-only preparation briefs.
6. Added the n8n reminder scaffold and GitHub-to-Netlify deployment configuration.

**Stack:** HTML, CSS, vanilla JavaScript, Node.js 22+, Express, `better-sqlite3` (local mode), Netlify Functions, Netlify Blobs, optional Gemini support in local mode and an n8n JSON scaffold.

## 7. Run it locally

Requires Node.js 22 or newer and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3103`. Local mode creates `data/bookings.sqlite`. It stores submitted names and email addresses locally, so use fictional details and keep the database private. This differs from the hosted function, which discards those contact fields.

To try the optional local Gemini brief, add a valid `GEMINI_API_KEY` to `.env`. Never commit `.env` or a real API key.

## 8. Deployment and configuration

Netlify publishes `public/` and deploys the API in `netlify/functions/api.mjs`. The site is linked to this repository's `main` branch; pushes trigger deployments. Netlify Blobs persists demo appointments and workflow events between deploys.

The deployed booking list and API are public. Only fictional data should be used. `workflows/booking-reminders.json` is an importable scaffold; reminders are logged as queued and are not sent by this site.

## 9. Data boundaries and known gaps

- The hosted dashboard exposes appointment business, service, date/time, status and preparation brief to any site visitor.
- Hosted customer names and email addresses are not stored. Local SQLite mode does store the submitted names and email addresses.
- No payment, email, SMS or reminder is sent.
- The overlap check is a read-modify-write operation in Blobs, not an atomic reservation. Use a transactional database or locking design before real bookings.
- Authentication, timezone handling, cancellation policy, rate limits and provider integrations are not implemented.
- Do not collect health information, home access details, confidential design notes or real customer data in this demo.

## 10. Files

| File | Purpose |
|---|---|
| `public/index.html` | Service catalogue, booking form and schedule dashboard structure |
| `public/styles.css` | Responsive layout and visual theme |
| `public/app.js` | Business switcher, API requests, bookings and dashboard rendering |
| `server.js` | Local Express and SQLite API with optional Gemini preparation brief |
| `netlify/functions/api.mjs` | Hosted API, validation and demo storage |
| `netlify.toml` | Publish directory and Netlify Function settings |
| `workflows/booking-reminders.json` | Importable n8n workflow scaffold |
| `.env.example` | Local port and optional Gemini settings example |

## 11. Troubleshooting

| What you see | Check |
|---|---|
| Service list does not load locally | Start the server with `npm run dev` and open port 3103. |
| A slot is rejected | Confirm the start time is on a half-hour, within business hours and does not overlap another confirmed demo booking. |
| Hosted customer name/email are blank | This is intentional; hosted records use a generic customer label and do not retain contact details. |
| AI mode says “rules demo” | Expected on Netlify. Gemini is available only in local mode when configured. |
| Local and hosted schedules differ | They use separate stores: local SQLite and hosted Netlify Blobs. |
