// services/calendar.service.js
// Public holidays and the leave calendar.
// Admins see every leave request. Employees see holidays and their own leave only.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const ADMIN_ROLES = ['SUPER_ADMIN', 'HR_ADMIN'];
const pad = (n) => String(n).padStart(2, '0');

// Holidays are plain dates. Stored as UTC midnight, so the day never shifts.
const holidayStart = (key) => new Date(`${key}T00:00:00.000Z`);
const holidayEnd = (key) => new Date(`${key}T23:59:59.999Z`);
const holidayKey = (d) => d.toISOString().slice(0, 10);

// Leave dates are stored as local midnight (the same way the leave service stores them)
const localStart = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};
const localEnd = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999);
};
const localKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

async function listHolidays(from, to) {
  const rows = await prisma.holiday.findMany({
    where: { date: { gte: holidayStart(from), lte: holidayEnd(to) } },
    orderBy: { date: 'asc' },
  });
  return rows.map((h) => ({ id: h.id, date: holidayKey(h.date), name: h.name }));
}

async function getCalendar(user, query) {
  const holidays = await listHolidays(query.from, query.to);

  const admin = ADMIN_ROLES.includes(user.role);
  const where = {
    status: { in: ['PENDING', 'APPROVED'] },
    startDate: { lte: localEnd(query.to) },
    endDate: { gte: localStart(query.from) },
  };

  if (admin) {
    if (query.departmentId) where.employee = { departmentId: query.departmentId };
  } else {
    if (!user.employeeId) return { holidays, leaves: [] };
    where.employeeId = user.employeeId;
  }

  const rows = await prisma.leaveRequest.findMany({
    where,
    orderBy: { startDate: 'asc' },
    include: {
      employee: {
        select: { id: true, firstName: true, lastName: true, department: { select: { name: true } } },
      },
    },
  });

  const leaves = rows.map((r) => ({
    id: r.id,
    employeeName: admin ? `${r.employee.firstName} ${r.employee.lastName}` : 'You',
    departmentName: r.employee.department ? r.employee.department.name : null,
    leaveType: r.leaveType,
    status: r.status,
    startDate: localKey(r.startDate),
    endDate: localKey(r.endDate),
  }));

  return { holidays, leaves };
}

async function createHoliday(data) {
  const existing = await prisma.holiday.findUnique({ where: { date: holidayStart(data.date) } });
  if (existing) throw new ApiError(409, `A holiday already exists on ${data.date}.`);

  const created = await prisma.holiday.create({
    data: { date: holidayStart(data.date), name: data.name },
  });
  return { id: created.id, date: holidayKey(created.date), name: created.name };
}

async function deleteHoliday(id) {
  const existing = await prisma.holiday.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Holiday not found.');
  await prisma.holiday.delete({ where: { id } });
  return { id, date: holidayKey(existing.date), name: existing.name };
}

module.exports = { getCalendar, listHolidays, createHoliday, deleteHoliday };
