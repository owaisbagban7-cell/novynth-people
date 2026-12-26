# API Reference

Base address during development: `http://localhost:4000/api`

## How requests and responses work

- Send and receive **JSON** (`Content-Type: application/json`).
- Protected endpoints need the login token in a header:
  `Authorization: Bearer <token>`
- Successful responses look like this:
  ```json
  { "success": true, "message": "Optional text", "data": { } }
  ```
- Errors look like this:
  ```json
  { "success": false, "message": "Readable reason" }
  ```
  Validation errors also include `errors.fieldErrors`, showing which field was wrong.
- **Roles:** `SUPER_ADMIN`, `HR_ADMIN`, `EMPLOYEE`. "Admin" below means `SUPER_ADMIN` or `HR_ADMIN`.

| Status code | Meaning |
|---|---|
| 200 / 201 | Success (201 means something new was created) |
| 400 | Bad request (invalid data or a rule was broken) |
| 401 | Not logged in, or the token is missing or expired |
| 403 | Logged in, but your role may not do this |
| 404 | Not found |
| 409 | Conflict (for example, a duplicate email) |
| 429 | Too many requests (slow down and try later) |

---

## Health

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/health` | Anyone | Checks the server and the database connection |

---

## Auth

| Method | Path | Who | Body / notes |
|---|---|---|---|
| POST | `/auth/login` | Anyone | `{ "email", "password" }` → `{ user, token }` |
| POST | `/auth/register` | Anyone | Creates an Employee login account. Any role sent in the request is ignored |
| POST | `/auth/logout` | Logged in | Records the logout in the audit log |
| GET | `/auth/me` | Logged in | Returns the current user |

Login is rate-limited (20 attempts per 10 minutes in production).

---

## Employees

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/employees` | Admin | Query: `search`, `departmentId`, `employmentStatus`, `page`, `limit`, `sortBy`, `sortOrder` |
| POST | `/employees` | Admin | Creates an employee and generates the next `EMP####` ID |
| GET | `/employees/me` | Logged in | Your own employee profile |
| GET | `/employees/export` | Admin | Downloads all employees as a CSV file |
| POST | `/employees/import` | Admin | Body `{ "csv": "<CSV text>" }`. Max 500 rows |
| GET | `/employees/:id` | Admin, or the employee themself | One employee |
| PUT | `/employees/:id` | Admin | Partial update (send only changed fields) |
| DELETE | `/employees/:id` | Admin | Removes the employee and their related records |

**Create body example:**
```json
{
  "firstName": "Asha",
  "lastName": "Rao",
  "email": "asha.rao@novynth.labs",
  "phone": "+91 90000 30001",
  "departmentId": 1,
  "jobTitle": "Product Designer",
  "employmentType": "FULL_TIME",
  "joiningDate": "2026-02-01",
  "employmentStatus": "ACTIVE",
  "workLocation": "HYBRID"
}
```

**Import response example:**
```json
{
  "success": true,
  "message": "Imported 1 employee(s). 2 row(s) could not be imported.",
  "data": {
    "created": 1,
    "failed": [
      { "line": 3, "email": "not-an-email", "reason": "Invalid email address" }
    ]
  }
}
```

---

## Departments

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/departments` | Logged in | Each item includes `_count.employees` |
| GET | `/departments/:id` | Logged in | One department |
| POST | `/departments` | Admin | Body `{ "name", "description?" }`. Names must be unique |
| PUT | `/departments/:id` | Admin | Partial update |
| DELETE | `/departments/:id` | Admin | Refused (400) while employees still belong to it |

---

## Attendance

Late rule: checking in after **09:30 India time** is recorded as `LATE`.

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/attendance/check-in` | Logged in with an employee profile | One check-in per day (409 if repeated) |
| POST | `/attendance/check-out` | Logged in with an employee profile | Needs a check-in first (400 otherwise) |
| GET | `/attendance/today` | Logged in with an employee profile | Today's record, or `null` |
| GET | `/attendance/me` | Logged in with an employee profile | Query: `from`, `to` (YYYY-MM-DD). Defaults to the last 30 days |
| GET | `/attendance` | Admin | Query: `date`, `employeeId`, `status`, `page`, `limit` |
| GET | `/attendance/summary` | Admin | Query: `date`. Counts per status for that day |
| POST | `/attendance/mark` | Admin | Body `{ employeeId, date, status, checkIn?, checkOut? }`. Creates or updates a day |
| PUT | `/attendance/:id` | Admin | Body `{ status?, checkIn?, checkOut? }` |

Statuses: `PRESENT`, `ABSENT`, `LATE`, `HALF_DAY`, `LEAVE`.

---

## Leave

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/leaves` | Logged in with an employee profile | Body `{ leaveType, startDate, endDate, reason? }`. Blocks overlapping pending or approved leave (409). Notifies HR and admins |
| GET | `/leaves/me` | Logged in with an employee profile | Query: `status?` |
| POST | `/leaves/:id/cancel` | Owner of the request | Only while `PENDING` |
| GET | `/leaves` | Admin | Query: `status`, `employeeId`, `page`, `limit` |
| PUT | `/leaves/:id/decision` | Admin | Body `{ status: "APPROVED" or "REJECTED", comment? }`. Notifies the employee |

Leave types: `ANNUAL`, `SICK`, `PERSONAL`, `MATERNITY`, `UNPAID`.

---

## Notifications

Each user sees only their own notifications.

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/notifications` | Logged in | Query: `page`, `limit`, `unread=true`. Also returns `unreadCount` |
| GET | `/notifications/unread-count` | Logged in | `{ unreadCount }` |
| PUT | `/notifications/:id/read` | Owner | Marks one as read |
| PUT | `/notifications/read-all` | Logged in | Marks all of your notifications as read |

---

## Analytics

| Method | Path | Who | Returns |
|---|---|---|---|
| GET | `/analytics/dashboard` | Admin | `totals`, `departmentHeadcount`, `employmentStatus`, `todayAttendance`, `attendanceTrend` (7 days), `leavesByType` |

---

## Audit Log

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/audit` | Super Admin | Query: `page`, `limit`, `action`, `entity`. Each entry includes the user who acted |

Actions recorded include `LOGIN`, `LOGOUT`, `CREATE`, `UPDATE`, `DELETE`, `APPLY`, `APPROVED`, `REJECTED`, `CANCEL`, `MARK`, `IMPORT`.

---

## Quick test with PowerShell

```powershell
$login = Invoke-RestMethod -Uri http://localhost:4000/api/auth/login -Method Post -ContentType "application/json" -Body (@{ email = "admin@novynth.labs"; password = "Admin@123456" } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.data.token)" }
Invoke-RestMethod -Uri http://localhost:4000/api/analytics/dashboard -Headers $headers
```

---

## Announcements

Company news. Admins publish, edit and archive. Employees read the ones meant for them.

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | `/announcements?page&limit&status` | Anyone logged in | Admins: filter by `status` (`active`, `scheduled`, `expired`, `archived`, `all`). Employees: only live announcements for them |
| POST | `/announcements` | Admin | Publish. Body: `title`, `body`, `audience` (`ALL` or `DEPARTMENTS`), `departmentIds` (required for DEPARTMENTS), optional `publishAt` and `expiresAt` |
| PUT | `/announcements/:id` | Admin | Edit any field, including `archived: true/false` |
| POST | `/announcements/:id/read` | Anyone who can see it | Marks it as read for you. Safe to call twice |

Each item includes `readByMe`, `readCount` (admins), `departments`, `publishAt`, `expiresAt` and `archived`.
Publishing a live announcement also creates a notification for each person it targets.

Example request body:
```json
{ "title": "Office closed on Friday", "body": "Maintenance day.", "audience": "ALL" }
```

---

## Calendar and Holidays

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | `/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD&departmentId` | Anyone logged in | Holidays and leave in the range. Admins see everyone's leave. Employees see only their own. Range can be at most one year |
| GET | `/holidays?from&to` | Anyone logged in | Holidays in the range |
| POST | `/holidays` | Admin | Body: `date` (YYYY-MM-DD) and `name`. One holiday per date (409 if it already exists) |
| DELETE | `/holidays/:id` | Admin | Removes a holiday |

---

## Documents

Private employee and company files. Files are stored in a folder the web cannot reach.

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | `/documents?page&limit&category&employeeId&status` | Anyone logged in | Admins: all documents (default: active). Employees: their own documents and active company-wide policies |
| POST | `/documents` | Admin | Upload. Body: `title`, `category`, `employeeId` (or `null` for company-wide), `fileName`, `mimeType` (`application/pdf`, `image/png`, `image/jpeg`), `contentBase64` |
| GET | `/documents/:id/download` | Anyone with permission | Returns the file as an attachment. Logged in the audit log |
| PUT | `/documents/:id` | Admin | Edit `title` or `category`, or set `archived: true/false` |

Categories: `CONTRACT`, `IDENTITY`, `CERTIFICATE`, `POLICY`, `OFFER_LETTER`, `OTHER`.
Limits: 5 MB per file. The file's contents must match its type (for example, a PDF must start with `%PDF`). Otherwise the upload is refused with 400.

---

## Reports

Admin only. Each report returns `columns`, `rows`, `summary` and a short `note`.

| Method | Address | What it does |
|---|---|---|
| GET | `/reports/attendance?from&to&departmentId` | One row per employee: present, late, half day, absent, on leave, attendance rate |
| GET | `/reports/leave?from&to&departmentId` | One row per leave request in the period, with days and status |
| GET | `/reports/employees?departmentId` | The current employee directory. The dates do not apply |

Add `&format=csv` to any of these to download a spreadsheet file (UTF-8 with a byte-order mark, so Excel shows names correctly).
Attendance rate = (present + late + half days × 0.5) ÷ (those + absent). Approved leave is not counted as absence.

