// services/department.service.js
const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

async function createDepartment(data) {
  const existing = await prisma.department.findUnique({ where: { name: data.name } });
  if (existing) throw new ApiError(409, 'A department with this name already exists.');

  return prisma.department.create({
    data: { name: data.name, description: data.description || null },
  });
}

async function listDepartments() {
  return prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { employees: true } } },
  });
}

async function getDepartmentById(id) {
  const dept = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { employees: true } } },
  });
  if (!dept) throw new ApiError(404, 'Department not found.');
  return dept;
}

async function updateDepartment(id, data) {
  const dept = await prisma.department.findUnique({ where: { id } });
  if (!dept) throw new ApiError(404, 'Department not found.');

  if (data.name && data.name !== dept.name) {
    const dup = await prisma.department.findUnique({ where: { name: data.name } });
    if (dup) throw new ApiError(409, 'A department with this name already exists.');
  }

  return prisma.department.update({
    where: { id },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.description !== undefined && { description: data.description || null }),
    },
  });
}

async function deleteDepartment(id) {
  const dept = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { employees: true } } },
  });
  if (!dept) throw new ApiError(404, 'Department not found.');
  if (dept._count.employees > 0) {
    throw new ApiError(400, 'Cannot delete a department that still has employees. Reassign or remove them first.');
  }
  await prisma.department.delete({ where: { id } });
  return true;
}

module.exports = {
  createDepartment,
  listDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
