// services/announcement.service.js
// Company announcements: publish, edit, archive, and track who has read them.
// Employees only see announcements that are live, not archived, and meant for them.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const ADMIN_ROLES = ['SUPER_ADMIN', 'HR_ADMIN'];
const isAdmin = (user) => ADMIN_ROLES.includes(user.role);

// The department of the logged-in employee (null for accounts that are not linked to an employee)
async function getViewerDepartmentId(user) {
  if (!user.employeeId) return null;
  const emp = await prisma.employee.findUnique({
    where: { id: user.employeeId },
    select: { departmentId: true },
  });
  return emp ? emp.departmentId : null;
}

// What an employee is allowed to see right now
function visibleWhere(departmentId) {
  const now = new Date();
  const audienceOr = [{ audience: 'ALL' }];
  if (departmentId) {
    audienceOr.push({ audience: 'DEPARTMENTS', departments: { some: { departmentId } } });
  }
  return {
    AND: [
      { archived: false },
      { publishAt: { lte: now } },
      { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      { OR: audienceOr },
    ],
  };
}

// Admin filter tabs
function statusWhere(status) {
  const now = new Date();
  switch (status) {
    case 'active':
      return {
        archived: false,
        publishAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      };
    case 'scheduled':
      return { archived: false, publishAt: { gt: now } };
    case 'expired':
      return { archived: false, expiresAt: { lte: now } };
    case 'archived':
      return { archived: true };
    default:
      return {}; // 'all'
  }
}

const include = (userId) => ({
  departments: { include: { department: { select: { id: true, name: true } } } },
  createdBy: { select: { firstName: true, lastName: true } },
  reads: { where: { userId }, select: { userId: true } },
  _count: { select: { reads: true } },
});

// Shape sent to the frontend
function serialize(a) {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    audience: a.audience,
    publishAt: a.publishAt,
    expiresAt: a.expiresAt,
    archived: a.archived,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    createdBy: a.createdBy ? `${a.createdBy.firstName} ${a.createdBy.lastName}` : null,
    departments: a.departments.map((d) => d.department),
    departmentIds: a.departments.map((d) => d.departmentId),
    readByMe: a.reads.length > 0,
    readCount: a._count ? a._count.reads : undefined,
  };
}

async function listAnnouncements(user, query) {
  let where;
  if (isAdmin(user)) {
    where = statusWhere(query.status || 'all');
  } else {
    where = visibleWhere(await getViewerDepartmentId(user));
  }

  const skip = (query.page - 1) * query.limit;
  const [rows, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { publishAt: 'desc' },
      include: include(user.id),
    }),
    prisma.announcement.count({ where }),
  ]);

  return {
    items: rows.map(serialize),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

// Throws 404 if the announcement does not exist or this user cannot see it
async function getVisibleOrThrow(user, id) {
  const where = { id };
  if (!isAdmin(user)) {
    Object.assign(where, visibleWhere(await getViewerDepartmentId(user)));
  }
  const row = await prisma.announcement.findFirst({ where, include: include(user.id) });
  if (!row) throw new ApiError(404, 'Announcement not found.');
  return row;
}

async function checkDepartmentsExist(ids) {
  if (ids.length === 0) return;
  const unique = [...new Set(ids)];
  const count = await prisma.department.count({ where: { id: { in: unique } } });
  if (count !== unique.length) {
    throw new ApiError(400, 'One or more selected departments do not exist.');
  }
}

function checkDates(publishAt, expiresAt) {
  if (expiresAt && publishAt && expiresAt <= publishAt) {
    throw new ApiError(400, 'Expiry must be after the publish date.');
  }
}

// Tell the right people about a new announcement (only when it goes live now)
async function notifyTargets(announcement, departmentIds) {
  const where =
    announcement.audience === 'ALL'
      ? {}
      : { employee: { departmentId: { in: departmentIds } } };

  const users = await prisma.user.findMany({ where, select: { id: true } });
  if (users.length === 0) return;

  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      title: 'New announcement',
      message: announcement.title,
      type: 'ANNOUNCEMENT',
    })),
  });
}

async function createAnnouncement(user, data) {
  const audience = data.audience;
  const departmentIds = audience === 'DEPARTMENTS' ? [...new Set(data.departmentIds)] : [];
  await checkDepartmentsExist(departmentIds);

  const publishAt = data.publishAt ? new Date(data.publishAt) : new Date();
  const expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  checkDates(publishAt, expiresAt);

  const created = await prisma.announcement.create({
    data: {
      title: data.title,
      body: data.body,
      audience,
      publishAt,
      expiresAt,
      createdById: user.id,
      departments: {
        create: departmentIds.map((departmentId) => ({ departmentId })),
      },
    },
    include: include(user.id),
  });

  if (publishAt <= new Date()) {
    await notifyTargets(created, departmentIds);
  }

  return serialize(created);
}

async function updateAnnouncement(user, id, data) {
  const existing = await prisma.announcement.findUnique({
    where: { id },
    include: { departments: true },
  });
  if (!existing) throw new ApiError(404, 'Announcement not found.');

  const audience = data.audience ?? existing.audience;
  const publishAt = data.publishAt ? new Date(data.publishAt) : existing.publishAt;
  let expiresAt;
  if (data.expiresAt === undefined) expiresAt = existing.expiresAt;
  else expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  checkDates(publishAt, expiresAt);

  // Department list: use the new one if given, otherwise keep the current one
  let departmentIds = existing.departments.map((d) => d.departmentId);
  if (data.departmentIds !== undefined) departmentIds = [...new Set(data.departmentIds)];
  if (audience === 'ALL') departmentIds = [];
  if (audience === 'DEPARTMENTS') {
    if (departmentIds.length === 0) {
      throw new ApiError(400, 'Choose at least one department.');
    }
    await checkDepartmentsExist(departmentIds);
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.announcementDepartment.deleteMany({ where: { announcementId: id } });
    if (departmentIds.length > 0) {
      await tx.announcementDepartment.createMany({
        data: departmentIds.map((departmentId) => ({ announcementId: id, departmentId })),
      });
    }
    return tx.announcement.update({
      where: { id },
      data: {
        title: data.title,
        body: data.body,
        audience,
        publishAt,
        expiresAt,
        archived: data.archived,
      },
      include: include(user.id),
    });
  });

  return serialize(updated);
}

// Marks an announcement as read by this user (safe to call more than once)
async function markRead(user, id) {
  await getVisibleOrThrow(user, id);
  await prisma.announcementRead.upsert({
    where: { announcementId_userId: { announcementId: id, userId: user.id } },
    create: { announcementId: id, userId: user.id },
    update: {},
  });
  return { id, readByMe: true };
}

module.exports = {
  listAnnouncements,
  getVisibleOrThrow,
  createAnnouncement,
  updateAnnouncement,
  markRead,
  serialize,
};
