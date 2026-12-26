// services/employeeCsv.service.js
// CSV export (download all employees) and CSV import (add many employees from a file).

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');
const { parseCsv, escapeCsv } = require('../utils/csv');
const { createEmployee } = require('./employee.service');
const { createEmployeeSchema } = require('../validators/employee.validators');

const MAX_IMPORT_ROWS = 500;

const EXPORT_COLUMNS = [
  'employeeId', 'firstName', 'lastName', 'email', 'phone', 'department',
  'jobTitle', 'employmentType', 'joiningDate', 'employmentStatus', 'workLocation',
];

// Date -> "YYYY-MM-DD" using local date parts (matches how dates are stored)
function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function exportEmployees() {
  const employees = await prisma.employee.findMany({
    include: { department: true },
    orderBy: { employeeId: 'asc' },
  });

  const lines = [EXPORT_COLUMNS.join(',')];
  for (const e of employees) {
    lines.push(
      [
        e.employeeId,
        e.firstName,
        e.lastName,
        e.email,
        e.phone,
        e.department ? e.department.name : '',
        e.jobTitle,
        e.employmentType,
        formatDate(e.joiningDate),
        e.employmentStatus,
        e.workLocation,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

async function importEmployees(csvText) {
  const { headers, rows } = parseCsv(csvText);

  const required = ['firstName', 'lastName', 'email', 'phone', 'department', 'jobTitle', 'employmentType', 'joiningDate'];
  const missing = required.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    throw new ApiError(400, `The CSV is missing required column(s): ${missing.join(', ')}`);
  }
  if (rows.length === 0) throw new ApiError(400, 'The CSV has no data rows under the header.');
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new ApiError(400, `Please import at most ${MAX_IMPORT_ROWS} rows at a time.`);
  }

  // Map department names (ignoring capitals) to their ids
  const departments = await prisma.department.findMany();
  const deptByName = new Map(departments.map((d) => [d.name.toLowerCase(), d.id]));

  const result = { created: 0, failed: [] };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const line = i + 2; // line 1 is the header, so data starts at line 2

    const departmentId = deptByName.get(row.department.toLowerCase());
    if (!departmentId) {
      result.failed.push({ line, email: row.email, reason: `Department "${row.department}" does not exist` });
      continue;
    }

    const candidate = {
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      departmentId,
      jobTitle: row.jobTitle,
      employmentType: row.employmentType,
      joiningDate: row.joiningDate,
      employmentStatus: row.employmentStatus || 'ACTIVE',
      workLocation: row.workLocation || 'ON_SITE',
    };

    // Same rules as the employee form
    const parsed = createEmployeeSchema.safeParse(candidate);
    if (!parsed.success) {
      result.failed.push({
        line,
        email: row.email,
        reason: parsed.error.issues.map((issue) => issue.message).join('; '),
      });
      continue;
    }

    try {
      await createEmployee(parsed.data);
      result.created += 1;
    } catch (err) {
      result.failed.push({ line, email: row.email, reason: err.message || 'Could not save this row' });
    }
  }

  return result;
}

module.exports = { exportEmployees, importEmployees };
