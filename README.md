# NOVYNTH PEOPLE

A full-stack **HR and people management system** built for NOVYNTH LABS PVT. LTD.
It runs the core of an HR department in one place: employees, departments, attendance, leave,
company announcements, a leave and holiday calendar, private employee documents, reports,
notifications, dashboard analytics, CSV import and export, and a security audit log.
Access is controlled by role, so each person sees only what their job needs.

> Built entirely with **free and open-source** tools. Total software cost: **₹0**.

---

## For the CEO: what the system does

| Role | Who | What they can do |
|---|---|---|
| **Super Admin** | CEO | Everything, including the **Audit Log** (who changed what, and when) |
| **HR Admin** | CTO, HR team | Manage employees, departments, attendance, leave, announcements, holidays, documents and reports |
| **Employee** | Everyone else | Check in and out, apply for leave, read announcements, see their own documents and calendar |

Employees never see other people's attendance, leave or private documents. The rules are enforced
on the server, not only in the menus.

---

## Features

| Area | What it does |
|---|---|
| **Sign-in** | Email and password login, secure token, logout. Public sign-up always creates an Employee account |
| **Roles** | `SUPER_ADMIN`, `HR_ADMIN`, `EMPLOYEE`, checked on every request |
| **Employees** | Add, edit, search, filter, sort, paginate. Automatic IDs (EMP0001, EMP0002…) |
| **CSV import and export** | Export the whole employee list to a spreadsheet. Import up to 500 employees at once, with a row-by-row report of anything that failed |
| **Departments** | Create, edit, delete (blocked while people still belong to it), headcount per department |
| **Attendance** | Check in and out, automatic LATE marking after 9:30 AM (India time), daily summary, admin corrections |
| **Leave** | Apply, cancel a pending request, approve or reject with a reason, overlap protection |
| **Announcements** | Publish, edit and archive company news. Send to everyone or to chosen departments. Schedule a start date and an expiry date. Employees mark them as read |
| **Calendar** | Month view of public holidays and leave. Admins add or remove holidays and filter by department |
| **Documents** | Upload contracts, certificates, ID documents, offer letters and policies (PDF, PNG or JPG, up to 5 MB). Files are checked by their contents and stored privately. Downloads are permission-checked and logged |
| **Reports** | Attendance, leave and employee-directory reports with date and department filters. Export to CSV or print |
| **Notifications** | Bell icon with a live unread count. Mark one or all as read. Updates about leave and new announcements |
| **Dashboard** | Real numbers and charts: headcount by department, employment status, 7-day attendance trend, leave by type, latest announcements |
| **Audit log** | Records logins, creates, edits, deletes, uploads, downloads, approvals and imports (Super Admin only) |
| **Look and feel** | Light theme by default, dark theme available, remembered between visits. Collapsible sidebar, mobile menu, and a help dialog |

---

## Tech Stack

| Layer | Tool | Why it was chosen |
|---|---|---|
| Frontend UI | **React** + **Vite** | Fast development server and a modern component model |
| Routing | **React Router** | Separate pages for each address, with login-protected routes |
| Charts | **Chart.js** (via react-chartjs-2) | Free, widely used charting library |
| Typography | **Inter** | Clear, readable interface font |
| Backend | **Node.js** + **Express.js** | Simple, popular REST API framework |
| Database | **MySQL 8** (Community Edition) | Free, reliable relational database |
| ORM | **Prisma 5** | Type-safe database access and schema-based migrations |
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
├── .env.example           # Template for your secrets (copy to backend/.env, never commit it)
├── .gitignore             # Keeps .env, node_modules and uploaded files out of Git
├── README.md              # This file
├── docs/
│   ├── BEGINNER-GUIDE.md  # Step-by-step setup in plain English
│   ├── API-REFERENCE.md   # Every backend address, who may use it, and what it returns
│   └── INTERVIEW-PREP.md  # Architecture and technical questions with answers
├── backend/
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma  # The database blueprint (tables and relationships)
│   │   ├── migrations/    # The history of database changes (applied in order)
│   │   ├── seed.js        # Fills the database with realistic demo data
│   │   └── add-people.js  # Adds named people as employees, with logins
│   ├── storage/           # Uploaded documents (created automatically, never committed)
│   └── src/
│       ├── index.js       # Starts the server and applies security middleware
│       ├── config/        # Settings (env.js) and the database connection (db.js)
│       ├── routes/        # Address → controller mapping, with login and role checks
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
# 1. Backend: install, update the database, load demo data, start the API (port 4000)
cd backend
npm install
npx prisma migrate dev
npm run seed
npm run dev

# 2. Frontend, in a second terminal: install and start the website (port 5173)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

`npx prisma migrate dev` applies every database change in `backend/prisma/migrations/`, in order.
It keeps existing data. Run it again after any update that includes a new migration folder.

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

Created by `npm run seed` and `node prisma/add-people.js`. **These are for testing only. Change them before any real use.**

| Person | Email | Password | Role |
|---|---|---|---|
| Super Admin (demo) | admin@novynth.labs | Admin@123456 | Super Admin |
| HR Admin (demo) | hr@novynth.labs | Hr@123456 | HR Admin |
| Employee (demo) | diya.patel@novynth.labs | Emp@123456 | Employee |
| Tejas Padaki (CTO) | tejas.padaki@novynth.labs | Novynth@2026 | HR Admin |
| Tejas Terse (CEO) | tejas.terse@novynth.labs | Novynth@2026 | Super Admin |
| Owais Bagban | owais.bagban@novynth.labs | Novynth@2026 | Employee |

The seed also creates `sneha.iyer@novynth.labs` and `karan.singh@novynth.labs` with the employee password.

---

## Security Measures

- **Passwords** are hashed with bcrypt. The database never stores a readable password.
- **Tokens (JWT)** expire automatically, and every protected request must include one.
- **Role checks** block employees from admin-only actions on the server, not just in the menu.
- **Public sign-up** cannot choose a role. Every new account starts as an Employee.
- **Validation (Zod)** rejects bad input before it reaches the database.
- **Uploaded documents** are checked by their file contents (not only their name), limited to 5 MB, and stored outside the public web folder. Every download is permission-checked and logged.
- **Helmet** adds protective HTTP headers.
- **CORS** allows only the frontend address set in `CLIENT_URL`.
- **Rate limiting** blocks floods of requests. Limits are relaxed in development and strict in production.
- **Secrets** live in `.env`, which Git ignores.
- **Audit log** records who did what, from which address, and when.
- **Prisma** uses parameterised queries, which protects against SQL injection.

---

## API Overview

All addresses start with `/api`. Full details are in [docs/API-REFERENCE.md](docs/API-REFERENCE.md).

| Group | Main addresses |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Employees | `GET/POST /api/employees`, `GET/PUT/DELETE /api/employees/:id`, `GET /api/employees/me`, `GET /api/employees/export`, `POST /api/employees/import` |
| Departments | `GET/POST /api/departments`, `GET/PUT/DELETE /api/departments/:id` |
| Attendance | `POST /api/attendance/check-in`, `POST /api/attendance/check-out`, `GET /api/attendance/today`, `GET /api/attendance/me`, `GET /api/attendance`, `GET /api/attendance/summary`, `POST /api/attendance/mark`, `PUT /api/attendance/:id` |
| Leave | `POST /api/leaves`, `GET /api/leaves/me`, `POST /api/leaves/:id/cancel`, `GET /api/leaves`, `PUT /api/leaves/:id/decision` |
| Announcements | `GET/POST /api/announcements`, `PUT /api/announcements/:id`, `POST /api/announcements/:id/read` |
| Calendar and holidays | `GET /api/calendar`, `GET/POST /api/holidays`, `DELETE /api/holidays/:id` |
| Documents | `GET/POST /api/documents`, `GET /api/documents/:id/download`, `PUT /api/documents/:id` |
| Reports | `GET /api/reports/attendance`, `GET /api/reports/leave`, `GET /api/reports/employees` (CSV with `format=csv`) |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all` |
| Analytics | `GET /api/analytics/dashboard` |
| Audit | `GET /api/audit` (Super Admin only) |

---

## Known Limitations

Being honest about what this version does not yet do:

- **Not built yet:** performance reviews, employee onboarding and offboarding checklists, leave balances and leave policies, global search, and the AI assistant.
- **Reports** export to CSV and print. PDF export is not built yet.
- **Announcements** notify employees when they are published. A scheduled announcement does not send notifications when its start date arrives.
- **Documents** are uploaded by HR admins only. Employees cannot upload their own files yet.
- **No real-time updates.** The bell refreshes every 30 seconds.
- **No "forgot password" email flow.** The system does not send email.
- **Profile photos** are not uploaded yet (the field exists in the database).
- **The login token** is stored in the browser's local storage. Production systems often use secure HTTP-only cookies, which resist certain attacks better.
- **No refresh tokens.** Users sign in again when a token expires.
- **Demo passwords** are in this public code. Change them before using the system with real data.
- **Development packages** show audit warnings from `npm audit`. They affect the local build tools, not the live data.

---

## Documentation

- [docs/BEGINNER-GUIDE.md](docs/BEGINNER-GUIDE.md): setup, updates and troubleshooting, step by step
- [docs/API-REFERENCE.md](docs/API-REFERENCE.md): every endpoint, its rules and example responses
- [docs/INTERVIEW-PREP.md](docs/INTERVIEW-PREP.md): architecture and technical questions with answers

## License

Built for NOVYNTH LABS PVT. LTD. as an interview project. All libraries used are free and open source.
