// services/report.service.js
// Builds the three company reports: attendance, leave and the employee directory.
// Every report returns the same shape: columns, rows and a short summary. CSV export reuses it.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const pad = (n) => String(n).padStart(2, '0');
const localKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOf = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};
const endOf = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999);
};
const DAY = 86400000;

const TYPES = ['attendance', 'leave', 'employees'];

const labelOf = (v) => (v ? String(v).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '');

// Only employees in the chosen department (or all of them)
function employeeFilter(departmentId) {
  return departmentId ? { departmentId } : {};
}

// For tables that link to the employee (attendance, leave): filter by the employee's department
function viaEmployee(departmentId) {
  return departmentId ? { employee: { departmentId } } : {};
}

// ---------- 1. Attendance per employee ----------
async function attendanceReport({ from, to, departmentId }) {
  const employees = await prisma.employee.findMany({
    where: employeeFilter(departmentId),
    orderBy: [{ firstName: 'asc' }],
    include: { department: { select: { name: true } } },
  });

  const records = await prisma.attendance.findMany({
    where: {
      date: { gte: startOf(from), lte: endOf(to) },
      ...viaEmployee(departmentId),
    },
    select: { employeeId: true, status: true },
  });

  const counts = new Map();
  for (const r of records) {
    if (!counts.has(r.employeeId)) counts.set(r.employeeId, {});
    const c = counts.get(r.employeeId);
    c[r.status] = (c[r.status] || 0) + 1;
  }

  const rows = employees.map((e) => {
    const c = counts.get(e.id) || {};
    const present = c.PRESENT || 0;
    const late = c.LATE || 0;
    const half = c.HALF_DAY || 0;
    const absent = c.ABSENT || 0;
    const leave = c.LEAVE || 0;
    const worked = present + late + half * 0.5;
    const eligible = worked + absent;
    const rate = eligible > 0 ? Math.round((worked / eligible) * 1000) / 10 : null;
    return {
      code: e.employeeId,
      name: `${e.firstName} ${e.lastName}`,
      department: e.department ? e.department.name : '',
      present,
      late,
      halfDay: half,
      absent,
      onLeave: leave,
      attendanceRate: rate === null ? '' : `${rate}%`,
      _rate: rate,
    };
  });

  const rated = rows.filter((r) => r._rate !== null);
  const avg = rated.length ? Math.round((rated.reduce((s, r) => s + r._rate, 0) / rated.length) * 10) / 10 : null;

  return {
    title: 'Attendance report',
    columns: [
      { key: 'code', label: 'Employee ID' },
      { key: 'name', label: 'Name' },
      { key: 'department', label: 'Department' },
      { key: 'present', label: 'Present' },
      { key: 'late', label: 'Late' },
      { key: 'halfDay', label: 'Half day' },
      { key: 'absent', label: 'Absent' },
      { key: 'onLeave', label: 'On leave' },
      { key: 'attendanceRate', label: 'Attendance rate' },
    ],
    rows: rows.map(({ _rate, ...r }) => r),
    summary: [
      { label: 'Employees', value: employees.length },
      { label: 'Average attendance', value: avg === null ? '—' : `${avg}%` },
      { label: 'Late arrivals', value: rows.reduce((s, r) => s + r.late, 0) },
      { label: 'Absences', value: rows.reduce((s, r) => s + r.absent, 0) },
    ],
    note: 'Attendance rate = (present + late + half days × 0.5) ÷ (those + absent). Approved leave is not counted as absence.',
  };
}

// ---------- 2. Leave requests in the period ----------
async function leaveReport({ from, to, departmentId }) {
  const leaves = await prisma.leaveRequest.findMany({
    where: {
      startDate: { lte: endOf(to) },
      endDate: { gte: startOf(from) },
      ...viaEmployee(departmentId),
    },
    orderBy: [{ startDate: 'asc' }],
    include: {
      employee: { select: { employeeId: true, firstName: true, lastName: true, department: { select: { name: true } } } },
    },
  });

  const rows = leaves.map((l) => {
    const days = Math.round((startOf(localKey(l.endDate)) - startOf(localKey(l.startDate))) / DAY) + 1;
    return {
      code: l.employee.employeeId,
      name: `${l.employee.firstName} ${l.employee.lastName}`,
      department: l.employee.department ? l.employee.department.name : '',
      leaveType: labelOf(l.leaveType),
      from: localKey(l.startDate),
      to: localKey(l.endDate),
      days,
      status: labelOf(l.status),
    };
  });

  const approved = leaves.filter((l) => l.status === 'APPROVED');
  const totalDays = rows.reduce((s, r) => s + r.days, 0);
  const pending = leaves.filter((l) => l.status === 'PENDING').length;
  const rejected = leaves.filter((l) => l.status === 'REJECTED').length;

  return {
    title: 'Leave report',
    columns: [
      { key: 'code', label: 'Employee ID' },
      { key: 'name', label: 'Name' },
      { key: 'department', label: 'Department' },
      { key: 'leaveType', label: 'Type' },
      { key: 'from', label: 'From' },
      { key: 'to', label: 'To' },
      { key: 'days', label: 'Days' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summary: [
      { label: 'Requests', value: leaves.length },
      { label: 'Approved', value: approved.length },
      { label: 'Pending', value: pending },
      { label: 'Rejected', value: rejected },
      { label: 'Total days', value: totalDays },
    ],
    note: 'Days count every calendar day from start to end, inclusive.',
  };
}

// ---------- 3. Employee directory ----------
async function employeesReport({ departmentId }) {
  const employees = await prisma.employee.findMany({
    where: employeeFilter(departmentId),
    orderBy: [{ firstName: 'asc' }],
    include: { department: { select: { name: true } } },
  });

  const rows = employees.map((e) => ({
    code: e.employeeId,
    name: `${e.firstName} ${e.lastName}`,
    email: e.email,
    department: e.department ? e.department.name : '',
    jobTitle: e.jobTitle,
    employmentType: labelOf(e.employmentType),
    status: labelOf(e.employmentStatus),
    joined: localKey(e.joiningDate),
  }));

  const byStatus = (s) => employees.filter((e) => e.employmentStatus === s).length;

  return {
    title: 'Employee directory',
    columns: [
      { key: 'code', label: 'Employee ID' },
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'department', label: 'Department' },
      { key: 'jobTitle', label: 'Job title' },
      { key: 'employmentType', label: 'Type' },
      { key: 'status', label: 'Status' },
      { key: 'joined', label: 'Joined' },
    ],
    rows,
    summary: [
      { label: 'Employees', value: employees.length },
      { label: 'Active', value: byStatus('ACTIVE') },
      { label: 'On probation', value: byStatus('PROBATION') },
      { label: 'On leave', value: byStatus('ON_LEAVE') },
    ],
    note: 'This report shows the current directory. The date range does not apply to it.',
  };
}

async function buildReport(type, query) {
  if (!TYPES.includes(type)) throw new ApiError(404, 'Unknown report.');
  const args = { from: query.from, to: query.to, departmentId: query.departmentId };
  if (type === 'attendance') return attendanceReport(args);
  if (type === 'leave') return leaveReport(args);
  return employeesReport(args);
}

module.exports = { buildReport, TYPES };
