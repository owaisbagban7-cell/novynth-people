// services/employee.service.js
// All the Employee "brain" logic: create, list, read, update, delete.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

// Build the next EMP#### id based on the highest existing number.
async function generateEmployeeId() {
  const rows = await prisma.employee.findMany({ select: { employeeId: true } });
  let max = 0;
  for (const r of rows) {
    const n = parseInt(String(r.employeeId).replace(/\D/g, ''), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `EMP${String(max + 1).padStart(4, '0')}`;
}

async function createEmployee(data) {
  const existing = await prisma.employee.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) throw new ApiError(409, 'An employee with this email already exists.');

  const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
  if (!dept) throw new ApiError(400, 'Selected department does not exist.');

  const employeeId = await generateEmployeeId();

  const employee = await prisma.employee.create({
    data: {
      employeeId,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      phone: data.phone,
      departmentId: data.departmentId,
      jobTitle: data.jobTitle,
      employmentType: data.employmentType,
      joiningDate: new Date(data.joiningDate),
      employmentStatus: data.employmentStatus,
      workLocation: data.workLocation,
      profileImage: data.profileImage || null,
    },
    include: { department: true },
  });
  return employee;
}

async function listEmployees({ search, departmentId, employmentStatus, page, limit, sortBy, sortOrder }) {
  const where = {};
  if (search) {
    where.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { email: { contains: search } },
    ];
  }
  if (departmentId) where.departmentId = departmentId;
  if (employmentStatus) where.employmentStatus = employmentStatus;

  const skip = (page - 1) * limit;
  const [total, employees] = await Promise.all([
    prisma.employee.count({ where }),
    prisma.employee.findMany({
      where,
      include: { department: true },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
  ]);

  return {
    employees,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getEmployeeById(id) {
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      department: true,
      attendances: { take: 5, orderBy: { date: 'desc' } },
      leaveRequests: { take: 5, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!employee) throw new ApiError(404, 'Employee not found.');
  return employee;
}

async function updateEmployee(id, data) {
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) throw new ApiError(404, 'Employee not found.');

  if (data.email && data.email.toLowerCase() !== employee.email) {
    const dup = await prisma.employee.findUnique({ where: { email: data.email.toLowerCase() } });
    if (dup) throw new ApiError(409, 'Another employee already uses this email.');
  }
  if (data.departmentId) {
    const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
    if (!dept) throw new ApiError(400, 'Selected department does not exist.');
  }

  const updated = await prisma.employee.update({
    where: { id },
    data: {
      ...(data.firstName && { firstName: data.firstName }),
      ...(data.lastName && { lastName: data.lastName }),
      ...(data.email && { email: data.email.toLowerCase() }),
      ...(data.phone && { phone: data.phone }),
      ...(data.departmentId && { departmentId: data.departmentId }),
      ...(data.jobTitle && { jobTitle: data.jobTitle }),
      ...(data.employmentType && { employmentType: data.employmentType }),
      ...(data.joiningDate && { joiningDate: new Date(data.joiningDate) }),
      ...(data.employmentStatus && { employmentStatus: data.employmentStatus }),
      ...(data.workLocation && { workLocation: data.workLocation }),
      ...(data.profileImage !== undefined && { profileImage: data.profileImage || null }),
    },
    include: { department: true },
  });
  return updated;
}

async function deleteEmployee(id) {
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) throw new ApiError(404, 'Employee not found.');
  await prisma.employee.delete({ where: { id } });
  return true;
}

async function getMyEmployeeProfile(employeeId) {
  if (!employeeId) throw new ApiError(404, 'No employee profile is linked to your account.');
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: { department: true },
  });
  if (!employee) throw new ApiError(404, 'Employee profile not found.');
  return employee;
}

module.exports = {
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getMyEmployeeProfile,
};
