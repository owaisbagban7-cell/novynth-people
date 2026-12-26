# Interview Preparation: NOVYNTH PEOPLE

Questions an interviewer is likely to ask, with clear answers you can explain in your own words.

---

## 1. Project overview

**Q: Describe the project in 30 seconds.**
NOVYNTH PEOPLE is a full-stack Employee Management System. It has a React frontend, an Express REST API, a MySQL database accessed through Prisma, and Zod validation. It supports three roles, and covers employees, departments, attendance, leave, notifications, dashboard analytics, CSV import and export, and an audit log. It runs entirely on free tools.

**Q: Why this stack?**
- **React + Vite:** component-based UI with very fast development feedback.
- **Express:** minimal, widely used, and easy to read for a REST API.
- **MySQL:** mature relational database that suits structured HR data with clear relationships.
- **Prisma:** type-safe queries, readable schema, and migrations that record every change.
- **Zod:** one source of truth for validation rules, with clear error messages.

**Q: Why separate frontend and backend?**
The backend is the only place that applies business rules and touches the database. The frontend can be replaced or extended (a mobile app, for example) without changing the rules. Security is enforced on the server, because anything in the browser can be changed by the user.

---

## 2. Architecture

**Q: Explain the backend layers.**
A request flows through: **routes** (match the URL) → **middleware** (security, login check, role check, validation) → **controller** (reads the request, sends the response) → **service** (business rules and database work) → **Prisma** → **MySQL**. Each layer does one job, which makes the code easier to test and change.

**Q: What is the purpose of the service layer?**
It holds the business rules, such as "an employee cannot have two overlapping leave requests" or "a department cannot be deleted while it has people in it". Controllers stay thin, and services can be reused by different routes.

**Q: What is middleware?**
A function that runs between the request and the final handler. Examples here: `helmet` (security headers), `cors`, the rate limiter, `protect` (login check), `restrictTo` (role check), and `validate` (Zod checks).

**Q: How does the frontend reach the backend?**
Vite's development proxy forwards any request starting with `/api` to `http://localhost:4000`. The browser only talks to one address, so there are no cross-origin problems during development. CORS is still configured for safety.

**Q: How is the code organised on the frontend?**
Pages (one per screen), components (reusable pieces like `Modal`, `Badge`, `Avatar`), contexts (shared state for login and theme), one API helper (`api/client.js`), and a central `App.jsx` that defines routes and who may see them.

---

## 3. Database and Prisma

**Q: Describe the main tables and their relationships.**
- `Employee` belongs to one `Department` (many employees per department).
- `Attendance` and `LeaveRequest` belong to one `Employee`.
- `User` is a login account, optionally linked to one `Employee`.
- `Notification` belongs to one `User`.
- `AuditLog` records who did what, optionally linked to a `User`.

**Q: Why does `Attendance` have a unique constraint on `employeeId` and `date`?**
It guarantees each employee has at most one attendance record per day, even if two requests arrive at the same moment. The database enforces the rule, not just the code.

**Q: What is a migration?**
A recorded, repeatable change to the database structure. `prisma migrate dev` creates these files, so every developer and the live server end up with the same tables.

**Q: What does `onDelete: Cascade` do?**
When a parent record (such as an employee) is deleted, its child records (such as attendance) are deleted automatically, so no orphaned rows remain.

**Q: How do you prevent SQL injection?**
Prisma sends values as separate parameters, never by joining text into the SQL. User input is also validated by Zod before it reaches the database.

**Q: Why use `Promise.all` in analytics and list queries?**
Independent queries run at the same time, which reduces waiting. For example, the dashboard counts, groups and lists run in parallel.

---

## 4. Authentication and security

**Q: How do passwords get stored?**
Using bcrypt, which applies a slow, salted, one-way hash. Even if the database leaks, the original passwords cannot be read back. Login compares the typed password with the stored hash.

**Q: What is a JWT and how is it used here?**
A JSON Web Token is a signed string that contains the user's id, role, and email. The server signs it with `JWT_SECRET` at login. On each request, the server verifies the signature, so the token cannot be forged without the secret. It expires automatically.

**Q: Where is the token stored, and what is the risk?**
In the browser's local storage. The risk is that a script injected into the page (cross-site scripting, XSS) could read it. The safer option for production is an HTTP-only cookie, which scripts cannot read. I'd mention this as a known trade-off and a next improvement.

**Q: What is RBAC?**
Role-Based Access Control. Each user has a role (`SUPER_ADMIN`, `HR_ADMIN`, `EMPLOYEE`), and each route lists the roles allowed to use it. The `restrictTo` middleware checks this on the server.

**Q: Why hide menu items if the server checks anyway?**
Hiding them improves the experience, but it is not security. The server check is the real protection, which is why an employee calling an admin URL directly still gets a 403 error.

**Q: How does rate limiting protect the app?**
It counts requests per client within a time window and blocks clients who exceed the limit. Login is stricter, which slows down password guessing. Limits are relaxed in development so testing is not blocked, and strict in production.

**Q: What does Helmet do?**
It sets HTTP headers that reduce common attacks, such as clickjacking (hiding the page inside another site) and content sniffing.

**Q: What is CORS?**
A browser rule that blocks a web page from calling an API on a different address unless the API allows it. We allow only the frontend address set in `CLIENT_URL`.

**Q: How are secrets handled?**
Secrets such as the database password and JWT secret live in `.env`, which is excluded from Git. The code reads them from environment variables, and startup fails if required values are missing or too short (checked by Zod in `config/env.js`).

**Q: What does the audit log protect against?**
It creates a trail of logins, edits, deletions and approvals. It helps investigate problems and shows accountability. Only Super Admins can read it, and entries are never edited through the app.

---

## 5. Validation and error handling

**Q: Why validate on both frontend and backend?**
The frontend validation gives fast feedback. The backend validation is the real guard, because the frontend can be bypassed.

**Q: How are errors handled consistently?**
A central error handler converts all errors into the same JSON shape. Zod errors return field-level details, Prisma errors (such as duplicate values) return readable messages, and custom `ApiError` objects carry an HTTP status code.

**Q: What is the `asyncHandler` helper for?**
Errors in async functions would otherwise crash or be missed by Express. The helper passes them to the error handler automatically.

**Q: How does CSV import handle bad data?**
Each row is validated separately. Good rows are saved, and bad rows are reported with their line number and the reason. One bad row does not stop the others.

---

## 6. Business rules

**Q: How is late attendance decided?**
A check-in after 09:30 India time is marked `LATE`. The time is computed with the `Asia/Kolkata` time zone, so the rule is correct regardless of where the server runs.

**Q: How is leave overlap prevented?**
Before saving, the service looks for any pending or approved request for the same employee whose dates overlap the new request. If one exists, the request is refused with a 409 conflict.

**Q: Why can't a department be deleted when it has employees?**
Deleting it would leave employees without a valid department. The service checks the employee count first and refuses with a clear message.

---

## 7. Frontend

**Q: How does the dark and light theme work?**
All colours are CSS variables. The theme context sets a `data-theme` attribute on the `<html>` element, and the CSS switches the variable values. The choice is saved in local storage.

**Q: How are protected pages implemented?**
`ProtectedRoute` checks the logged-in user. Without a user it redirects to login, and if the user's role is not allowed it shows an access-denied message.

**Q: Why does the notification bell update on its own?**
The layout asks the server for the unread count every 30 seconds, and it refreshes immediately when a notification is read, through a custom browser event.

**Q: How are charts built?**
Chart.js draws the graphics on a canvas, and the react-chartjs-2 wrapper connects it to React. The data comes from one dashboard endpoint, so the page makes a single request.

**Q: What happens when a request fails?**
The `api` helper throws an error containing the server's message, and pages show it in a toast message or an alert box, so the user knows what went wrong.

---

## 8. Testing, quality and deployment

**Q: How did you test the system?**
Each module was tested with real requests against the MySQL database, using PowerShell commands, and then through the browser. Edge cases were checked too: duplicate emails, invalid CSV rows, repeated check-ins, and overlapping leave.

**Q: What would you add next for production?**
- Automated tests (Jest or Vitest for logic, Playwright for the browser).
- HTTP-only cookies instead of local storage for tokens.
- Refresh tokens and a password-reset flow with email.
- Profile photo uploads with size and type checks.
- HTTPS and a hosted MySQL database, with backups.
- Logging to a service, and monitoring.
- Removing the unused `multer` package and resolving dev-tool audit warnings.

**Q: How would you deploy this for free?**
Frontend build (`npm run build`) on a free static host such as Netlify or Vercel. Backend on a free-tier Node host or a small VPS, with MySQL on a free tier or self-hosted. Environment variables are set in the host's dashboard, never committed.

**Q: What did you learn from the build?**
Expect to explain trade-offs: for example, the choice of local storage for tokens, relaxed development rate limits, and why business rules live in services. Being clear about limitations is a strength in an interview.

---

## 9. Quick-fire questions

| Question | Short answer |
|---|---|
| What HTTP status means "forbidden"? | 403: logged in, but not allowed |
| What is a 401? | Not logged in, or the token is missing or invalid |
| What does `PUT` vs `POST` mean? | PUT updates an existing item, POST creates a new one |
| What is pagination for? | Returning results in pages so large lists stay fast |
| What is an index? | A lookup shortcut the database keeps, such as on `date` in attendance |
| What is a foreign key? | A column that points to another table's primary key |
| What does `async/await` do? | Lets code wait for slow work (like a database call) without freezing |
| What is an environment variable? | A setting provided from outside the code, such as a port or password |
| What is idempotency? | Doing the same request twice has the same effect as doing it once |
| Why use `const` by default? | It prevents accidental reassignment, which makes code easier to trust |

---

## 10. Newer modules: questions and answers

**Why are uploaded documents not in the public web folder?**
Anything in a public folder can be guessed or shared as a link, and anyone with the link can open it.
Here the files live in `backend/storage`, which the web server never serves. The only way to get a file
is the download route, which checks the user's permissions first and writes an audit log entry.

**How do you stop someone uploading a harmful file by renaming it?**
The server checks the file's first bytes (its "magic number"). A PDF must start with `%PDF`, a PNG with
the PNG signature, a JPEG with `FF D8 FF`. The file name and the declared type alone are not trusted.
Files over 5 MB are refused, and stored files get random names so the original name is never used on disk.

**Why does the upload route accept a bigger request than the rest of the API?**
The file is sent as base64 text inside JSON, which makes it about a third larger. The route-level limit
(8 MB) is set only on `/api/documents`. The general limit stays at 10 KB, so most of the API is protected
against large request bodies. The employee CSV import has its own 1 MB limit.

**Why do holidays and leave use different date handling?**
Holidays are plain calendar dates, so they are stored at UTC midnight and never shift when the server's
time zone changes. Leave dates were already stored as local midnight by the leave module, so the calendar
reads them the same way. Mixing the two would shift a holiday by a day, so each is handled on its own terms.

**How is attendance rate calculated?**
Present and late count as worked days, half days count as half, and absent counts against the rate.
Approved leave is not treated as absence. Days with no record are not counted at all. The report prints
this definition under the table, so the number is never a mystery.

**Why does sign-up ignore a role field?**
Anyone can call a public endpoint. If it accepted a role, a visitor could create a Super Admin account.
The fix is in the validation rules and the service: public sign-up always creates an Employee, and admin
roles can only be set by an existing admin or a seed script.

**Who gets notified about an announcement?**
When an announcement goes live at the moment it is published, the system creates a notification for every
person it targets: everyone for "All staff", or the members of the chosen departments. Scheduled
announcements do not create notifications later. That is a known limitation, and a scheduled job would
fix it.

**Why is the report export a UTF-8 file with a byte-order mark?**
Excel opens a CSV file using the system's default encoding unless the file says otherwise. The three
invisible bytes at the start tell Excel the file is UTF-8, so names such as Aarav or Bagban display
correctly instead of as garbled characters.

**What would you improve next?**
Scheduled notifications, leave balances and policies (accrual and carry-forward), PDF exports, employee
self-service for documents, real-time updates instead of 30-second polling, and secure HTTP-only cookies
in place of storing the token in the browser.
