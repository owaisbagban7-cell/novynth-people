# NOVYNTH PEOPLE

A full-stack **Employee Management System** (EMS) built for NOVYNTH LABS PVT. LTD.
It manages employees, departments, attendance, leave requests, notifications, dashboard analytics,
CSV import/export, and a security audit log, with role-based access for three kinds of users.

> Built entirely with **free and open-source** tools. Total cost: **₹0**.

---

## Features

| Area | What it does |
|---|---|
| **Authentication** | Login with email and password, secure token (JWT), logout, "who am I" |
| **Roles (RBAC)** | `SUPER_ADMIN` (everything), `HR_ADMIN` (people & leave), `EMPLOYEE` (self-service) |
| **Employees** | Add, view, edit, delete, search, filter, sort, paginate, auto IDs (EMP0001…) |
| **CSV** | Export the full employee list to a spreadsheet file; import many employees at once with row-by-row error reports |
| **Departments** | Create, edit, delete (blocked while people still belong to it), employee counts |
| **Attendance** | Check in / check out, automatic LATE marking after 9:30 AM (IST), daily summary, admin corrections |
| **Leave** | Apply, cancel pending requests, approve or reject with a note, overlap protection |
| **Notifications** | Bell icon with live unread count, mark one or all as read |
| **Dashboard** | Real charts: headcount by department, employment status, 7-day attendance trend, leave by type |
| **Audit log** | Records logins, creates, edits, deletes, approvals and imports (Super Admin only) |
| **Theme** | Dark and light mode, remembered between visits |

---

## Tech Stack

| Layer | Tool | Why it was chosen |
|---|---|---|
| Frontend UI | **React** + **Vite** | Fast development server and a modern component model |
| Routing | **React Router** | Separate pages for each URL, with login-protected routes |
| Charts | **Chart.js** (via react-chartjs-2) | Free, widely used charting library |
| Backend | **Node.js** + **Express.js** | Simple, popular REST API framework |
| Database | **MySQL 8** (Community Edition) | Free, reliable relational database |
| ORM | **Prisma** | Type-safe database access, schema-based migrations |
| Validation | **Zod** | Checks every incoming request before it touches the database |
| Passwords | **bcryptjs** | Stores passwords as one-way hashes |
| Tokens | **jsonwebtoken** (JWT) | Proves who is logged in on each request |
| Security headers | **Helmet** | Sets safer HTTP headers automatically |
| Cross-origin | **CORS** | Allows only our frontend address to call the API |
| Rate limiting | **express-rate-limit** | Slows down brute-force and spam attempts |
| Config | **dotenv** | Keeps secrets in a `.env` file, out of the code |

---

## Project Structure

```
novynth-people/
├── .env.example           # Template for your secrets (copy to .env, never commit .env)
├── .gitignore             # Keeps .env, node_modules and other junk out of Git
├── README.md              # This file
├── docs/
│   ├── BEGINNER-GUIDE.md  # Step-by-step setup in plain English
│   ├── API-REFERENCE.md   # Every backend URL, who may use it, and what it returns
│   └── INTERVIEW-PREP.md  # Architecture and technical questions with answers
├── backend/
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma  # The database blueprint (tables and relationships)
│   │   └── seed.js        # Fills the database with realistic demo data
│   └── src/
│       ├── index.js       # Starts the server and applies security middleware
│       ├── config/        # Settings (env.js) and the database connection (db.js)
│       ├── routes/        # URL → controller mapping, with login and role checks
│       ├── controllers/   # Turns requests into service calls and JSON responses
│       ├── services/      # The business rules (the "brain" of each feature)
│       ├── validators/    # Zod rules for each request
│       ├── middleware/    # Auth, roles, validation, rate limits, errors
│       └── utils/         # Helpers: JWT, passwords, CSV, errors, logging
└── frontend/
    ├── index.html
    ├── vite.config.js     # Dev server + proxy that forwards /api to the backend
    └── src/
        ├── App.jsx        # Page routes and who may see them
        ├── api/client.js  # One helper for every backend call
        ├── context/       # Login state and theme state shared across the app
        ├── components/    # Layout, icons, pop-ups, badges, toasts, and more
        ├── pages/         # One file per screen
        └── utils/         # Date and text formatting
```

---

## Quick Start (for developers)

You need **Node.js 20+**, **MySQL 8**, and **Git**. The beginner guide walks through each one.

```bash
# 1. Backend: install, create the tables, load demo data, start the API (port 4000)
cd backend
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev

# 2. Frontend, in a second terminal: install and start the website (port 5173)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Your `.env` file

Create a file named `.env` in the **backend** folder, using `.env.example` as the template.
It must contain your own MySQL password and two long random secrets. Never share it or commit it.

```
PORT=4000
NODE_ENV=development
DATABASE_URL="mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/novynth_people"
JWT_SECRET="a-long-random-string"
SESSION_SECRET="another-long-random-string"
CLIENT_URL="http://localhost:5173"
RATE_LIMIT_MAX=100
```

Generate a random secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Demo Accounts

Created by `npm run seed`. **These are for testing only. Change them before any real use.**

| Role | Email | Password | Can do |
|---|---|---|---|
| Super Admin | admin@novynth.labs | Admin@123456 | Everything, including the audit log |
| HR Admin | hr@novynth.labs | Hr@123456 | Manage employees, departments, attendance, leave |
| Employee | diya.patel@novynth.labs | Emp@123456 | Own profile, check in/out, own leave, notifications |

(The seed also creates `sneha.iyer@novynth.labs` and `karan.singh@novynth.labs` with the same employee password.)

---

## Security Measures

- **Passwords** are hashed with bcrypt. The database never stores a readable password.
- **Tokens (JWT)** expire automatically, and every protected request must include one.
- **Role checks** (`restrictTo`) block employees from admin-only actions on the server, not just in the menu.
- **Validation (Zod)** rejects bad input before it reaches the database.
- **Helmet** adds protective HTTP headers.
- **CORS** allows only the frontend address set in `CLIENT_URL`.
- **Rate limiting** blocks floods of requests. Limits are relaxed in development and strict in production.
- **Secrets** live in `.env`, which Git ignores.
- **Audit log** records who did what, from which address, and when.
- **Prisma** uses parameterised queries, which protects against SQL injection.

---

## API Overview

All endpoints start with `/api`. Full details are in [docs/API-REFERENCE.md](docs/API-REFERENCE.md).

| Group | Main endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Employees | `GET/POST /api/employees`, `GET/PUT/DELETE /api/employees/:id`, `GET /api/employees/me`, `GET /api/employees/export`, `POST /api/employees/import` |
| Departments | `GET/POST /api/departments`, `GET/PUT/DELETE /api/departments/:id` |
| Attendance | `POST /api/attendance/check-in`, `POST /api/attendance/check-out`, `GET /api/attendance/today`, `GET /api/attendance/me`, `GET /api/attendance`, `GET /api/attendance/summary`, `POST /api/attendance/mark`, `PUT /api/attendance/:id` |
| Leave | `POST /api/leaves`, `GET /api/leaves/me`, `POST /api/leaves/:id/cancel`, `GET /api/leaves`, `PUT /api/leaves/:id/decision` |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all` |
| Analytics | `GET /api/analytics/dashboard` |
| Audit | `GET /api/audit` (Super Admin only) |

---

## Known Limitations

Being honest about what this version does not yet do:

- The login token is stored in the browser's local storage. Production systems often use secure HTTP-only cookies instead, which resist certain attacks better.
- There is no "forgot password" email flow, and no email is sent by the system.
- Profile photos are not uploaded yet (the field exists in the database).
- There is no refresh-token system, so users log in again when a token expires.
- Some development-only packages report audit warnings from `npm audit`. These affect the local build tools, not the live app's data.
- The `multer` package is listed but not used; it can be removed.

---

## Documentation

- [docs/BEGINNER-GUIDE.md](docs/BEGINNER-GUIDE.md): setup and troubleshooting, step by step
- [docs/API-REFERENCE.md](docs/API-REFERENCE.md): every endpoint, its rules and example responses
- [docs/INTERVIEW-PREP.md](docs/INTERVIEW-PREP.md): architecture and technical questions with answers

## License

Built for NOVYNTH LABS PVT. LTD. as an interview project. All libraries used are free and open source.
