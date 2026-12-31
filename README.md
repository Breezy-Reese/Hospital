# Hospital Management System

A full-stack hospital system: a public hospital page, a patient portal, and a staff workspace
(admin, doctor, nurse, receptionist, pharmacist).

**Stack:** Node.js + Express + MongoDB (Mongoose) backend, React + Vite + Tailwind frontend.

## What it does

| Area | Who | What |
|---|---|---|
| Public home page | Anyone | Departments, doctors, today's open slots, beds free, hours, emergency number. No personal data. |
| Patient portal | Patients | Sign up, book/cancel appointments, see own records, lab results, bills; edit details, change password. |
| Staff dashboard | All staff | Hospital-wide dashboard, patients, appointments, doctors, departments, ward and beds, pharmacy. |
| Doctor workspace | Doctors | Own day's patients (start/complete), own lab requests, medical records. |
| Medical records, Lab reports | Admin, doctor, nurse | Doctors/admin write; nurses read (lab: nurses can enter results). |
| Billing | Admin, receptionist | Invoices, payments (cash, M-Pesa, card, insurance), print, void (admin). |
| Inventory | Admin, pharmacist, nurse (doctors read) | General stock with low-stock flags. |
| Reports | Admin | Date-range report, charts, payments CSV. |
| Staff, Settings | Admin (Settings: everyone) | Create/disable staff, link doctor logins; hospital details; own password. |

## Setup (first time)

You need Node.js 18+ and MongoDB running locally (or a MongoDB Atlas connection string).

```bash
# 1. Backend
cd backend
cp .env.example .env          # then edit .env: set JWT_SECRET to a long random string
npm install
npm run seed                  # demo data. WARNING: wipes the database it points at
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Demo logins created by the seed:

| Role | Email | Password |
|---|---|---|
| Admin | admin@hospital.com | admin123 |
| Doctor | doctor@hospital.com | doctor123 |
| Patient | patient@hospital.com | patient123 |

**Change these before real use.** Create real staff on the Staff page, then disable or delete the demo accounts.

## Running the automated tests

```bash
cd backend
npm test            # 53 tests against a real MongoDB
cd ../frontend
npm test            # 7 tests for the form logic
```

The backend tests use their own databases (`hospital_test`, `hospital_ratelimit_test`, `hospital_seed_test`)
on `MONGO_TEST_URL` (default `mongodb://127.0.0.1:27017`). They wipe those databases and refuse to run
against any database whose name doesn't end in `test`. Your real data is never touched.

They cover: who can reach what (every role), login/sign-up abuse, patient data isolation, booking
conflicts, doctor scoping, records and lab visibility, invoice maths and payment rules, beds vs
admissions, staff protections, reports, settings, rate limiting, and the seed script.

For manual testing in the browser, follow **TESTING.md**.

## Project layout

```
backend/   app.js (Express app)  server.js (starts it)  routes/  controllers/  models/  middleware/  tests/  seed.js
frontend/  src/pages  src/components  src/utils  tests/
```

`backend/check-doctor-link.js` is a diagnostic: `node check-doctor-link.js <doctor-email>` explains why a
doctor login can't open the doctor workspace, and can link it.

## Putting it online

1. Use MongoDB Atlas (or another managed MongoDB) and set `MONGO_URI`.
2. Backend `.env`: `NODE_ENV=production`, a strong `JWT_SECRET` (the server refuses to start in production
   with a weak one), `CLIENT_URL=https://your-site`, and `TRUST_PROXY=1` if behind a proxy.
3. Frontend: set `VITE_API_URL=https://your-api/api`, run `npm run build`, host the `dist/` folder.
   Make sure the host sends unknown paths to `index.html` (single-page app).
4. Serve both over HTTPS. Take regular database backups.
5. Edit the hospital name, phone, hours and so on in **Settings**, and add a hero photo at
   `frontend/public/images/hero.jpg`.

## Known limitations (be aware before real patients use it)

- **No email or SMS.** There is no "forgot password" link: an admin can reset a staff password on the Staff
  page, but a patient who forgets theirs has no self-service reset yet. No appointment reminders either.
- **No online payments.** Payments are recorded by staff. There is no M-Pesa/card gateway, no refunds,
  and no insurance claims workflow.
- **No audit trail** of who changed what (payments do record who received them).
- **No file uploads.** Doctor photos are pasted as links; there are no scanned lab reports or attachments.
- Every doctor shares the same fixed 30-minute slots (9:00-12:30, 2:00-4:30). No individual schedules or leave days.
- Single hospital, single language (English), prices in KES.
- The login token is kept in the browser's local storage (a common trade-off for this kind of app).
- Medical and billing software can fall under health-data and privacy rules in your country.
  Get this reviewed before storing real patient data.
