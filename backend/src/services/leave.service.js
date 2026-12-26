// services/leave.service.js
// Leave "brain": apply, cancel, list, approve or reject, and notify people.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

// "YYYY-MM-DD" -> local midnight Date (same convention as the seed and attendance)
function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Inclusive number of days, e.g. 1 Jan to 3 Jan = 3 days
function countDays(start, end) {
  return Math.round((end - start) / 86400000) + 1;
}

// Tell every HR and Super Admin about something new
async function notifyAdmins(title, message) {
  const admins = await prisma.user.findMany({
    where: { role: { in: ['SUPER_ADMIN', 'HR_ADMIN'] } },
    select: { id: true },
  });
  if (admins.length === 0) return;
  await prisma.notification.createMany({
    data: admins.map((a) => ({ userId: a.id, title, message, type: 'LEAVE' })),
  });
}

async function applyLeave(employeeId, data) {
  if (!employeeId) {
    throw new ApiError(400, 'Your login is not linked to an employee profile, so you cannot apply for leave.');
  }
  const start = keyToDate(data.startDate);
  const end = keyToDate(data.endDate);

  // Block overlapping requests that are still pending or already approved
  const overlap = await prisma.leaveRequest.findFirst({
    where: {
      employeeId,
      status: { in: ['PENDING', 'APPROVED'] },
      startDate: { lte: end },
      endDate: { gte: start },
    },
  });
  if (overlap) {
    throw new ApiError(409, 'You already have a pending or approved leave that overlaps these dates.');
  }

  const request = await prisma.leaveRequest.create({
    data: {
      employeeId,
      leaveType: data.leaveType,
      startDate: start,
      endDate: end,
      reason: data.reason || null,
      status: 'PENDING',
    },
    include: { employee: { select: { firstName: true, lastName: true } } },
  });

  const days = countDays(start, end);
  await notifyAdmins(
    'New leave request',
    `${request.employee.firstName} ${request.employee.lastName} requested ${days} day(s) of ${data.leaveType} leave.`
  );
  return request;
}

async function listMyLeaves(employeeId, query) {
  if (!employeeId) return [];
  return prisma.leaveRequest.findMany({
    where: {
      employeeId,
      ...(query.status && { status: query.status }),
    },
    orderBy: { startDate: 'desc' },
  });
}

async function listLeaves(query) {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.employeeId) where.employeeId = query.employeeId;

  const skip = (query.page - 1) * query.limit;
  const [requests, total] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ status: 'asc' }, { startDate: 'desc' }],
      include: {
        employee: { select: { employeeId: true, firstName: true, lastName: true } },
      },
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  return {
    requests,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

// Employee withdraws their own request, but only while it's still PENDING
async function cancelLeave(employeeId, id) {
  const request = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!request) throw new ApiError(404, 'Leave request not found.');
  if (request.employeeId !== employeeId) {
    throw new ApiError(403, 'You can only cancel your own leave requests.');
  }
  if (request.status !== 'PENDING') {
    throw new ApiError(400, 'Only pending requests can be cancelled.');
  }
  await prisma.leaveRequest.delete({ where: { id } });
  return true;
}

// Admin approves or rejects. The employee gets a notification about the decision.
async function decideLeave(id, deciderUserId, data) {
  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    include: { employee: { select: { firstName: true, lastName: true } } },
  });
  if (!request) throw new ApiError(404, 'Leave request not found.');
  if (request.status !== 'PENDING') {
    throw new ApiError(400, 'This request has already been decided.');
  }

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: { status: data.status, approvedById: deciderUserId },
  });

  // Let the employee know, if they have a login account
  const employeeUser = await prisma.user.findUnique({
    where: { employeeId: request.employeeId },
    select: { id: true },
  });
  if (employeeUser) {
    const from = request.startDate.toDateString();
    const to = request.endDate.toDateString();
    const extra = data.comment ? ` Note: ${data.comment}` : '';
    await prisma.notification.create({
      data: {
        userId: employeeUser.id,
        title: `Leave ${data.status.toLowerCase()}`,
        message: `Your ${request.leaveType} leave from ${from} to ${to} was ${data.status.toLowerCase()}.${extra}`,
        type: 'LEAVE',
      },
    });
  }

  return updated;
}

module.exports = {
  applyLeave,
  listMyLeaves,
  listLeaves,
  cancelLeave,
  decideLeave,
};
