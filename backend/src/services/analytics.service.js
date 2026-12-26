// services/analytics.service.js
// Dashboard "brain": counts and grouped numbers for the charts. Admin only.

const prisma = require('../config/db');

const TIME_ZONE = 'Asia/Kolkata';

// Today's date as "YYYY-MM-DD" in India time
function todayKey() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

// "YYYY-MM-DD" -> local midnight Date (same convention as attendance)
function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Date -> "YYYY-MM-DD" using local date parts
function dateToKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function getDashboard() {
  const today = keyToDate(todayKey());

  // The last 7 days, oldest first (today is the last one)
  const trendDays = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    trendDays.push(d);
  }
  const trendStart = trendDays[0];

  const [
    totalEmployees,
    activeEmployees,
    totalDepartments,
    pendingLeaves,
    departments,
    statusGroups,
    todayGroups,
    trendRecords,
    leaveTypeGroups,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { employmentStatus: 'ACTIVE' } }),
    prisma.department.count(),
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
    prisma.department.findMany({
      select: { name: true, _count: { select: { employees: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.employee.groupBy({ by: ['employmentStatus'], _count: { _all: true } }),
    prisma.attendance.groupBy({ by: ['status'], where: { date: today }, _count: { _all: true } }),
    prisma.attendance.findMany({
      where: { date: { gte: trendStart, lte: today } },
      select: { date: true, status: true },
    }),
    prisma.leaveRequest.groupBy({ by: ['leaveType'], _count: { _all: true } }),
  ]);

  // Today's attendance: count each status, plus how many employees haven't been marked yet
  const todayAttendance = { PRESENT: 0, LATE: 0, ABSENT: 0, HALF_DAY: 0, LEAVE: 0, notMarked: 0 };
  let markedToday = 0;
  for (const g of todayGroups) {
    todayAttendance[g.status] = g._count._all;
    markedToday += g._count._all;
  }
  todayAttendance.notMarked = Math.max(0, totalEmployees - markedToday);

  // 7-day trend: one row per day with counts of each status
  const trendMap = {};
  for (const d of trendDays) {
    trendMap[dateToKey(d)] = { date: dateToKey(d), PRESENT: 0, LATE: 0, ABSENT: 0, HALF_DAY: 0, LEAVE: 0 };
  }
  for (const r of trendRecords) {
    const row = trendMap[dateToKey(r.date)];
    if (row) row[r.status] += 1;
  }

  return {
    totals: {
      employees: totalEmployees,
      activeEmployees,
      departments: totalDepartments,
      pendingLeaves,
    },
    departmentHeadcount: departments.map((d) => ({ name: d.name, count: d._count.employees })),
    employmentStatus: statusGroups.map((g) => ({ status: g.employmentStatus, count: g._count._all })),
    todayAttendance,
    attendanceTrend: Object.values(trendMap),
    leavesByType: leaveTypeGroups.map((g) => ({ type: g.leaveType, count: g._count._all })),
  };
}

module.exports = { getDashboard };
