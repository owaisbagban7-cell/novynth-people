// controllers/department.controller.js
const asyncHandler = require('../utils/asyncHandler');
const {
  createDepartment,
  listDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require('../services/department.service');
const { logAction } = require('../services/audit.service');

const create = asyncHandler(async (req, res) => {
  const dept = await createDepartment(req.body);
  await logAction({
    userId: req.user.id,
    action: 'CREATE',
    entity: 'Department',
    entityId: dept.id,
    description: `Created department ${dept.name}`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Department created', data: dept });
});

const list = asyncHandler(async (req, res) => {
  const depts = await listDepartments();
  res.json({ success: true, data: depts });
});

const getOne = asyncHandler(async (req, res) => {
  const dept = await getDepartmentById(parseInt(req.params.id, 10));
  res.json({ success: true, data: dept });
});

const update = asyncHandler(async (req, res) => {
  const dept = await updateDepartment(parseInt(req.params.id, 10), req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPDATE',
    entity: 'Department',
    entityId: dept.id,
    description: `Updated department ${dept.name}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Department updated', data: dept });
});

const remove = asyncHandler(async (req, res) => {
  await deleteDepartment(parseInt(req.params.id, 10));
  await logAction({
    userId: req.user.id,
    action: 'DELETE',
    entity: 'Department',
    entityId: parseInt(req.params.id, 10),
    description: `Deleted department id ${req.params.id}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Department deleted' });
});

module.exports = { create, list, getOne, update, remove };
