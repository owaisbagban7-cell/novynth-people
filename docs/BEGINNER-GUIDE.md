# Beginner Guide: Running NOVYNTH PEOPLE on Your Own Computer

This guide explains every step in plain English, for someone new to coding. Follow the steps in order.

---

## Part 1: What you are building

NOVYNTH PEOPLE has **three pieces** that work together:

| Piece | What it is | Everyday comparison |
|---|---|---|
| **Frontend** | The web pages you see and click (React, in the browser) | The menu and dining room of a restaurant |
| **Backend** | The server that applies the rules (Express, Node.js) | The kitchen, which checks every order |
| **Database** | Where the information is stored permanently (MySQL) | The storeroom with labelled shelves |

Frontend and backend talk through an **API** (a set of web addresses that send and receive data, usually in a format called **JSON**). **Prisma** is the translator between the backend and MySQL, so the code can say "give me employee number 5" without writing raw database language.

You will run **three terminals** at the same time:

| Terminal | Runs | Keep it open? |
|---|---|---|
| Terminal 1 | The backend server | Yes, always |
| Terminal 2 | Commands like tests or setup | Only while you type |
| Terminal 3 | The frontend website | Yes, always |

A **terminal** is a window where you type commands. In VS Code, click the **+** button in the terminal panel to open one.

---

## Part 2: Install the free tools (one time only)

Each tool is free. Install them in this order.

1. **Node.js (LTS version)** runs JavaScript on your computer outside the browser. Download it from nodejs.org.
   - Check it worked: type `node -v` in a terminal. You should see a version number such as `v26.x`.
2. **VS Code** is the code editor where you open and edit the project. Download it from code.visualstudio.com.
3. **Git** lets you save and share versions of your code. Download it from git-scm.com with the default options.
   - Check: `git --version`.
4. **MySQL Community Server 8** stores the data. Install it with the MySQL Installer from dev.mysql.com. Choose "Custom", pick MySQL Server 8.x, set a **root password** and write it down somewhere safe.
   - The installer says "32-bit", but it installs the 64-bit version too, which is correct for a 64-bit computer.

---

## Part 3: Get the project folder ready

1. Create a folder named `novynth-people`, for example `C:\novynth-people`.
2. Open it in VS Code: **File → Open Folder**.
3. Copy the `backend` and `frontend` folders (with all their files) into it.
4. Create a file named **`.env`** inside the **backend** folder. Copy the template from `.env.example`, then replace:
   - `YOUR_MYSQL_ROOT_PASSWORD` with the MySQL password you chose.
   - The two `replace-with-...` secrets with long random text (see README, "Your .env file").
5. **Never** share this file, paste it into a chat, or upload it to GitHub.

---

## Part 4: Fix a common Windows problem (only if you see a red "running scripts is disabled" error)

Windows sometimes blocks `npm`. Open **PowerShell as normal user** and run:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Type `Y` and press Enter. This only affects your user account and is safe.

---

## Part 5: Start the backend (Terminal 1)

```powershell
cd C:\novynth-people\backend
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
```

| Command | What it means | What you should see |
|---|---|---|
| `npm install` | Downloads the libraries the backend needs | `added 142 packages` |
| `npx prisma migrate dev --name init` | Creates all the tables in MySQL | `Your database is now in sync with your schema` |
| `npm run seed` | Fills the tables with demo employees and records | `✅ Seed complete!` and a box of demo logins |
| `npm run dev` | Starts the server and restarts it on each save | `listening on port 4000` |

**Check it works:** open http://localhost:4000/api/health in your browser. You should see `"database":"connected"`.

Leave this terminal running.

---

## Part 6: Start the frontend (Terminal 3)

Open a new terminal (**+** button) and type:

```powershell
cd C:\novynth-people\frontend
npm install
npm run dev
```

**Expected:** a line showing `Local: http://localhost:5173/`.

Open **http://localhost:5173** in Chrome or Edge, and log in with the demo accounts from the README.

---

## Part 7: A tour of the app

| Page | Who sees it | What you can do |
|---|---|---|
| Dashboard | Everyone | Admins see charts. Employees see a check-in button |
| Employees | Admins | Search, add, edit, delete, import and export CSV files |
| Departments | Everyone can view; admins can change | Add, edit, delete (only when empty) |
| Attendance | Everyone | Employees check in and out. Admins review and correct days |
| Leave | Everyone | Employees apply. Admins approve or reject |
| Notifications | Everyone | Read and clear messages |
| Audit Log | Super Admin only | See every recorded action |

Use the **sun/moon** icon at the top to switch between dark and light themes.

---

## Part 8: Working with CSV files

A **CSV file** is a plain-text spreadsheet. Each line is a row, and commas separate the columns.

**To export:** go to Employees, click **Export CSV**. Open the file in Excel or Google Sheets.

**To import:** prepare a file with this first line (the headers):

```
firstName,lastName,email,phone,department,jobTitle,employmentType,joiningDate
```

Each row below it could look like this:

```
Test,Person,test.person@novynth.labs,+91 90000 20001,Engineering,QA Engineer,FULL_TIME,2026-01-10
```

Rules:
- The department name must match an existing department exactly (for example `Engineering`).
- Dates use `YYYY-MM-DD`.
- Employment types are `FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERN`.
- Maximum 500 rows per import.

If a row has a problem, the import still saves the good rows and lists the bad ones with the reason.

---

## Part 9: Common problems and fixes

| What you see | What it means | How to fix it |
|---|---|---|
| `Route not found` | The server is running old code | Stop the server (Ctrl + C) and run `npm run dev` again |
| `EADDRINUSE ... :::4000` | An old server is still running on port 4000 | Run `Stop-Process -Id (Get-NetTCPConnection -LocalPort 4000).OwningProcess -Force`, then start again |
| `Environment variable not found: DATABASE_URL` | `.env` is in the wrong folder | Put `.env` inside the `backend` folder |
| `Unable to connect to the remote server` | The backend is not running | Start Terminal 1 with `npm run dev` |
| `Too many requests` | The rate limiter stopped you | Wait a few minutes, or restart the backend in development |
| `Cannot find path ... backend` | You're in the wrong folder | Run `cd C:\novynth-people` first, then `cd backend` |
| `Unique constraint failed` during seed | Old seed file was used | Replace `backend/prisma/seed.js` with the current version |
| Terminal shows `>>` | PowerShell is waiting for more text | Press Ctrl + C and paste the command again |

**General rule:** if something breaks, copy the **red error text** exactly and share it. Never share passwords or the contents of `.env`.

---

## Part 10: Glossary

- **API**: a set of web addresses that programs use to send and receive data.
- **Authentication**: proving who you are (logging in).
- **Authorisation / RBAC**: deciding what a logged-in person may do, based on their role.
- **bcrypt**: a method that turns a password into a scrambled form that cannot be reversed.
- **CORS**: a browser rule about which websites may call the backend.
- **Component**: a reusable piece of a web page (a button, a card, a table).
- **Controller**: backend code that receives a request and sends back a response.
- **Dependency**: a free library your project uses, installed by `npm install`.
- **Endpoint**: one specific API address, such as `GET /api/employees`.
- **Environment variables (.env)**: secret settings kept outside the code.
- **Express**: the backend framework that handles web requests.
- **JWT**: a signed token that proves you logged in, sent with each request.
- **Migration**: a recorded change to the database structure.
- **Middleware**: code that runs between a request and the final handler (for example, checking the login).
- **MySQL**: a database that stores data in tables with rows and columns.
- **Node.js**: a program that runs JavaScript on your computer.
- **npm**: the tool that installs and runs JavaScript libraries and scripts.
- **ORM (Prisma)**: a tool that lets code work with the database using normal JavaScript objects.
- **Port**: a numbered door on your computer. The backend uses 4000 and the frontend uses 5173.
- **REST**: a common style of designing APIs around resources and HTTP methods (GET, POST, PUT, DELETE).
- **Route**: a rule that connects a URL to code.
- **Seed**: sample data loaded for testing.
- **Terminal**: a text window where you type commands.
- **Validation (Zod)**: checking that incoming data has the right shape before using it.

---

## Part 11: What's new, and how to update your copy

The project now includes these features: Announcements, Calendar with holidays, Documents, Reports,
a light theme (dark is still available), a collapsible sidebar, and a help dialog.

### Updating an existing copy (PowerShell)

Do this after copying new files into your project folder.

1. **Stop both servers.** In each terminal window, press Ctrl+C.
2. **Apply database changes.** Run these in the backend folder:
   ```
   cd C:\novynth-people\backend
   npm install
   npx prisma migrate dev
   ```
   The command lists any new migration folders it applies. It keeps your data.
   Ignore any "Update available" box about Prisma. The project uses version 5.22 on purpose.
3. **Start the backend:** `npm run dev`. Wait for "listening on port 4000".
4. **Start the frontend** in its own window: `cd C:\novynth-people\frontend`, then `npm run dev`.

### Adding the named people with logins

This runs once, or again after you edit the list in `backend\prisma\add-people.js`.
It is safe to re-run: existing people are updated, not duplicated.

```
cd C:\novynth-people\backend
node prisma/add-people.js
```

### Where your uploaded documents are kept

Uploaded files are saved in `backend\storage\documents`. The folder is created automatically
the first time the backend starts. It is excluded from GitHub on purpose, so employee files
never leave your computer.

### Checking that everything works

- **Admin login:** Announcements, Calendar, Documents and Reports appear in the sidebar. Audit Log appears only for the Super Admin.
- **Employee login** (for example Diya Patel): Reports is not shown. Her own documents and the calendar appear.
- **Light and dark:** use the sun/moon button at the top right. Your choice is remembered.

### If something goes wrong

- **"Cannot find module" after an update:** run `npm install` again in the backend folder.
- **"Table does not exist" or a similar database error:** run `npx prisma migrate dev` again, then restart the backend.
- **Any other error:** copy the red text from the terminal and check the Troubleshooting section above first.
