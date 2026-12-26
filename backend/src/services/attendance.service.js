// services/attendance.service.js
// Attendance "brain": check-in, check-out, history, summaries and corrections.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

// Office rules (India time). Anyone checking in after this time is marked LATE.
const LATE_AFTER = '09:30';
const TIME_ZONE = 'Asia/Kolkata';

// Today's date as "YYYY-MM-DD" in India time.
function todayKey() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

// Turn "YYYY-MM-DD" into a date at local midnight (same convention the seed uses).
function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Current India time as "HH:MM", e.g. "09:42"
function nowIndiaHHMM() {
  return new Date().toLocaleTimeString('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// Recent days default: last 30 days, as YYYY-MM-DD strings.
function defaultRange() {
  const to = todayKey();
  const fromDate = keyToDate(to);
  fromDate.setDate(fromDate.getDate() - 30);
  const from = `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, '0')}-${String(fromDate.getDate()).padStart(2, '0')}`;
  return { from, to };
}

async function checkIn(employeeId) {
  if (!employeeId) {
    throw new ApiError(400, 'Your login is not linked to an employee profile, so you cannot check in.');
  }
  const date = keyToDate(todayKey());
  const existing = await prisma.attendance.findUnique({
    where: { employeeId_date: { employeeId, date } },
  });
  if (existing && existing.checkIn) {
    throw new ApiError(409, 'You have already checked in today.');
  }

  const status = nowIndiaHHMM() > LATE_AFTER ? 'LATE' : 'PRESENT';
  return prisma.attendance.upsert({
    where: { employeeId_date: { employeeId, date } },
    update: { checkIn: new Date(), status },
    create: { employeeId, date, checkIn: new Date(), status },
  });
}

async function checkOut(employeeId) {
  if (!employeeId) {
    throw new ApiError(400, 'Your login is not linked to an employee profile, so you cannot check out.');
  }
  const date = keyToDate(todayKey());
  const existing = await prisma.attendance.findUnique({
    where: { employeeId_date: { employeeId, date } },
  });
  if (!existing || !existing.checkIn) {
    throw new ApiError(400, 'You need to check in before you can check out.');
  }
  if (existing.checkOut) {
    throw new ApiError(409, 'You have already checked out today.');
  }
  return prisma.attendance.update({
    where: { id: existing.id },
    data: { checkOut: new Date() },
  });
}

async function getToday(employeeId) {
  if (!employeeId) return null;
  const date = keyToDate(todayKey());
  return prisma.attendance.findUnique({
    where: { employeeId_date: { employeeId, date } },
  });
}

async function listMine(employeeId, query) {
  if (!employeeId) return [];
  const range = defaultRange();
  const from = query.from || range.from;
  const to = query.to || range.to;
  return prisma.attendance.findMany({
    where: { employeeId, date: { gte: keyToDate(from), lte: keyToDate(to) } },
    orderBy: { date: 'desc' },
  });
}

async function listAttendance(query) {
  const where = {};
  if (query.date) where.date = keyToDate(query.date);
  if (query.employeeId) where.employeeId = query.employeeId;
  if (query.status) where.status = query.status;

  const skip = (query.page - 1) * query.limit;
  const [records, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      include: {
        employee: { select: { employeeId: true, firstName: true, lastName: true } },
      },
    }),
    prisma.attendance.count({ where }),
  ]);

  return {
    records,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

// Counts of each status for one day (defaults to today). Used by the dashboard.
async function summary(dateKey) {
  const key = dateKey || todayKey();
  const groups = await prisma.attendance.groupBy({
    by: ['status'],
    where: { date: keyToDate(key) },
    _count: { _all: true },
  });
  const result = { date: key, PRESENT: 0, ABSENT: 0, LATE: 0, HALF_DAY: 0, LEAVE: 0 };
  for (const g of groups) result[g.status] = g._count._all;
  return result;
}

// Admin: record or correct a day for one employee (creates it if missing).
async function markAttendance(data) {
  const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
  if (!employee) throw new ApiError(404, 'Employee not found.');

  const date = keyToDate(data.date);
  const extra = {
    checkIn: data.checkIn ? new Date(data.checkIn) : null,
    checkOut: data.checkOut ? new Date(data.checkOut) : null,
  };
  return prisma.attendance.upsert({
    where: { employeeId_date: { employeeId: data.employeeId, date } },
    update: { status: data.status, ...extra },
    create: { employeeId: data.employeeId, date, status: data.status, ...extra },
  });
}

// Admin: edit an existing record.
async function updateAttendance(id, data) {
  const record = await prisma.attendance.findUnique({ where: { id } });
  if (!record) throw new ApiError(404, 'Attendance record not found.');

  return prisma.attendance.update({
    where: { id },
    data: {
      ...(data.status && { status: data.status }),
      ...(data.checkIn !== undefined && { checkIn: data.checkIn ? new Date(data.checkIn) : null }),
      ...(data.checkOut !== undefined && { checkOut: data.checkOut ? new Date(data.checkOut) : null }),
    },
  });
}

module.exports = {
  checkIn,
  checkOut,
  getToday,
  listMine,
  listAttendance,
  summary,
  markAttendance,
  updateAttendance,
};
