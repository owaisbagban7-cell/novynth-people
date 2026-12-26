// controllers/employee.controller.js
// Turn HTTP requests into service calls and send JSON responses.

const asyncHandler = require('../utils/asyncHandler');
const {
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getMyEmployeeProfile,
} = require('../services/employee.service');
const { logAction } = require('../services/audit.service');

const create = asyncHandler(async (req, res) => {
  const employee = await createEmployee(req.body);
  await logAction({
    userId: req.user.id,
    action: 'CREATE',
    entity: 'Employee',
    entityId: employee.id,
    description: `Created employee ${employee.employeeId}`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Employee created', data: employee });
});

const list = asyncHandler(async (req, res) => {
  const result = await listEmployees(req.query);
  res.json({ success: true, data: result.employees, pagination: result.pagination });
});

const getOne = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  // An EMPLOYEE role may only view their own profile.
  if (req.user.role === 'EMPLOYEE' && req.user.employeeId !== id) {
    return res.status(403).json({ success: false, message: 'You can only view your own profile.' });
  }
  const employee = await getEmployeeById(id);
  res.json({ success: true, data: employee });
});

const update = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const employee = await updateEmployee(id, req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPDATE',
    entity: 'Employee',
    entityId: id,
    description: `Updated employee ${employee.employeeId}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Employee updated', data: employee });
});

const remove = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await deleteEmployee(id);
  await logAction({
    userId: req.user.id,
    action: 'DELETE',
    entity: 'Employee',
    entityId: id,
    description: `Deleted employee id ${id}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Employee deleted' });
});

const getMe = asyncHandler(async (req, res) => {
  const employee = await getMyEmployeeProfile(req.user.employeeId);
  res.json({ success: true, data: employee });
});

module.exports = { create, list, getOne, update, remove, getMe };
