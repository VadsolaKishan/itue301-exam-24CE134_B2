# MediSlot Clinic Appointment Booking System (ITUE301 Set B)

A full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, **bcrypt**, **node-cache**, and **Node.js `EventEmitter`**.

> **Repository:** `itue301-exam-24CE134_B2` (Roll Number: `24CE134`, Batch: `B2`)

---

## Project Structure

```text
.
├── README.md
├── .gitignore
├── postman/
│   ├── MediSlot_API_Collection.json
│   └── MediSlot_Local_Environment.json
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── appointmentRoutes.js
│   │   └── adminRoutes.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── appointmentController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── validateAppointment.js
│   │   ├── notFound.js
│   │   └── errorHandler.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   └── scripts/seed.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles.css
        ├── api/client.js
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ToastContext.jsx
        ├── utils/appointmentDisplay.js
        ├── components/
        │   ├── Icons.jsx
        │   ├── Footer.jsx
        │   ├── NavBar.jsx
        │   ├── ProtectedRoute.jsx
        │   └── AppointmentCard.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── BookAppointmentPage.jsx
            ├── MyAppointmentsPage.jsx
            ├── DoctorPanel.jsx
            ├── AdminDashboardPage.jsx
            ├── AdminDoctorsPage.jsx
            ├── AdminPatientsPage.jsx
            └── AdminAppointmentsPage.jsx
```

---

## Setup & Run Instructions

### 1. MongoDB Setup

1. Ensure MongoDB Community Server is running locally on `127.0.0.1:27017` (or have a MongoDB Atlas connection string ready).
2. The application uses exact collection names: `User`, `Doctor`, and `Appointment` inside the target database (default: `medislot`).

### 2. Backend Setup (`backend/`)

```bash
cd backend
npm install
```

Create `backend/.env` by copying `backend/.env.example` and filling in local values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=<your_local_jwt_secret>
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
SEED_DOCTOR_EMAIL=doctor@medislot.local
SEED_DOCTOR_PASSWORD=<your_local_demo_doctor_password>
```

> **Security:** Never commit `.env` files, real passwords, or JWT tokens to Git.

Seed the database (idempotent, safe to re-run):

```bash
npm run seed
```

This creates 4 doctors (including 1 doctor with `isAvailable: false`) and upserts the demo doctor login directly in the `User` collection with `role: 'doctor'` and a bcrypt-hashed password.

Start the Express API server:

```bash
npm start
# or
node server.js
```

API base URL: `http://localhost:5000/api/v1`

### 3. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
```

Create `frontend/.env` by copying `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Available frontend scripts:

```bash
npm run dev       # Development server (http://localhost:5173)
npm run build     # Production bundle output in dist/
npm run preview   # Production preview server (http://localhost:4173)
```

### 4. Demo Patient & Doctor Logins

- **Demo Doctor Login:** Configured via `SEED_DOCTOR_EMAIL` and `SEED_DOCTOR_PASSWORD` in `backend/.env` before running `npm run seed`. Signing in navigates to `/doctor`.
- **Demo Patient Login:** Open the Login page (`/`), click the **Register Patient** tab (or call `POST /api/v1/auth/register` with `name`, `email`, `phone`, and `password`), then sign in on the **Sign In** tab. Patient accounts always receive `role: 'patient'` on the server regardless of any client-supplied role.

---

## API Overview (`/api/v1`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (hashes password with bcrypt, ignores client role) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with `node-cache` (60s TTL, `X-Cache: MISS` / `HIT`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Validate input, check clashes, compute fee, save & emit reminder |
| `GET` | `/api/v1/appointments/my` | Patient | List authenticated patient's appointments sorted newest first |
| `GET` | `/api/v1/appointments/doctor` | Doctor | List appointments assigned to the logged-in doctor's linked profile |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel a `booked` appointment atomically; frees slot for rebooking |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status strictly forward: `booked` -> `checked-in` -> `in-consultation` -> `completed` |
| `GET` | `/api/v1/admin/dashboard` | Admin | Summary counts (`totalDoctors`, `registeredPatients`, `bookedAppointments`, `cancelledAppointments`) and recent visits |
| `GET` | `/api/v1/admin/doctors` | Admin | List all doctors for availability management |
| `PATCH` | `/api/v1/admin/doctors/:id` | Admin | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `GET` | `/api/v1/admin/patients` | Admin | Searchable list of registered patients (passwords excluded) |
| `GET` | `/api/v1/admin/patients/:id/appointments` | Admin | Appointment history for a specific patient |
| `GET` | `/api/v1/admin/appointments` | Admin | Read-only list of all clinic appointments with doctor, date, and status filters |

Importable Postman files are provided in `postman/MediSlot_API_Collection.json` and `postman/MediSlot_Local_Environment.json`.

### Doctor Operations (Postman Examples)

1. **Toggle Doctor Availability & Invalidate Cache**
   - **Request:** `PATCH {{baseUrl}}/doctors/{{doctorId}}`
   - **Headers:** `Authorization: Bearer {{doctorToken}}`, `Content-Type: application/json`
   - **Body:** `{ "isAvailable": false }` (or `true`)
   - **Result:** Returns `200 OK` with updated doctor and clears the `doctors:all` cache so the next `GET {{baseUrl}}/doctors` returns `X-Cache: MISS`.

2. **Advance Appointment Status (Forward-Only)**
   - **Request:** `PATCH {{baseUrl}}/appointments/{{appointmentId}}/status`
   - **Headers:** `Authorization: Bearer {{doctorToken}}`, `Content-Type: application/json`
   - **Body:** `{ "status": "checked-in" }` (sequence: `booked` → `checked-in` → `in-consultation` → `completed`)
   - **Result:** Returns `200 OK` for the exact next stage, or `400 Bad Request` for skipped or backward transitions.

---

## Richardson Maturity Model (Task 3)

MediSlot's REST API reaches **Level 2** of the Richardson Maturity Model.
It exposes distinct resource-oriented endpoints (`/api/v1/doctors`, `/api/v1/appointments`) with standard HTTP methods (`GET`, `POST`, `PATCH`) and meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), while stopping short of Level 3 because responses do not embed HATEOAS hypermedia links.

---

## Production Bundle Measurement (Task 2)

Measured using `npm run build` (Vite v6.4.6) in `frontend/` before and after switching `DoctorPanel` to `React.lazy` + `Suspense`:

| Build Variant | Main JS Chunk (`index-*.js`) | Gzip Size | Separate `DoctorPanel` Chunk | Modules |
| --- | --- | --- | --- | --- |
| Before (eager import) | `279.28 kB` (`index-CksXsLTg.js`) | `88.06 kB` | None | `50` |
| After (`React.lazy` + `Suspense`) | `279.67 kB` (`index-CZlHLRAk.js`) | `88.27 kB` | `1.02 kB` (`DoctorPanel-Dt9KYTbx.js`, gzip `0.55 kB`) | `51` |

`DoctorPanel` is emitted into its own on-demand chunk (`DoctorPanel-Dt9KYTbx.js`), and `dist/index.html` only loads `index-CZlHLRAk.js` initially; the `DoctorPanel` chunk is fetched only when `/doctor` is opened (the `0.39 kB` entry difference comes from Vite's dynamic-import preload helper).

---

## Doctor List Cache Timings (Task 5)

### Measured via Local HTTP Verification (`GET /api/v1/doctors`)

Each `MISS` request followed a `PATCH /api/v1/doctors/:id` cache invalidation, and each `HIT` request immediately followed the `MISS`:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `1.66` | `0.54` |
| 2 | `2.05` | `0.74` |
| 3 | `1.47` | `0.50` |
| **Average** | **`1.73 ms`** | **`0.59 ms`** |

`X-Cache: HIT` responses are nearly three times faster than `X-Cache: MISS` responses because `node-cache` serves the doctor list directly from in-process memory rather than executing a MongoDB query over TCP.

### Postman GUI Timings

> **Pending capture:** Run `GET {{baseUrl}}/doctors` in Postman (alternating `PATCH /doctors/:id` before each `MISS`) and record the Postman response times if faculty requires Postman-app screenshots alongside the terminal HTTP timings above.

---

## Scaling Analysis: 3 Express Instances Behind a Load Balancer (Task 5)

When three Express instances run behind a load balancer, keeping state in local process memory breaks stateless service design: per-instance `node-cache` drifts out of sync after `PATCH /doctors/:id` invalidates only one instance, so replace it with a shared Redis cache. Similarly, an in-process `EventEmitter` only runs inside the originating instance and loses pending 2-second reminders if that instance restarts, so replace it with a durable message/job queue (such as BullMQ on Redis or RabbitMQ). Finally, a read-before-write `findOne` clash check suffers a race condition when two simultaneous requests hit different instances, which is prevented by enforcing atomicity in the shared MongoDB partial unique index (`uniq_active_doctor_date_slot`) that rejects the second insert with duplicate-key `11000` (mapped to `409`). Keeping cache, background queues, and uniqueness in shared backing services ensures every API instance remains stateless and horizontally scalable.

---

## Short Viva Guide

1. **Why store appointment dates at midnight UTC?**
   Normalizing `"YYYY-MM-DD"` to `00:00:00.000Z` ensures two bookings on the same date compare equal in MongoDB and prevents timezone shifts when displaying `DD/MM/YYYY` via UTC getters.
2. **Why have both `findOne` and a partial unique index for slot clashes?**
   `findOne` catches normal conflicts cleanly, while the partial unique index (`uniq_active_doctor_date_slot` covering `booked`, `checked-in`, `in-consultation`, `completed`) guarantees at the database level that two concurrent requests cannot double-book the same slot—and still permits rebooking once an appointment is `cancelled`.
3. **Why derive the payable fee during render on the frontend AND recompute it on the backend?**
   Frontend derivation (`Math.round(fee * 0.8)`) avoids stale state and gives instant feedback; backend recomputation enforces pricing integrity because client payloads cannot be trusted.
4. **Why is `AppointmentCard` presentational?**
   Keeping API calls inside `MyAppointmentsPage` lets `AppointmentCard` stay pure, reusable, and easy to test, emitting `onCancel(appointmentNo)` upward.
5. **How does `EventEmitter` keep `POST /appointments` non-blocking?**
   `appointmentEvents.emit('appointment-booked', ...)` schedules the 2-second `setTimeout` inside `reminderListener.js`, allowing Express to return `201` immediately (~7 ms) before `[REMINDER] done` logs 2 seconds later.
