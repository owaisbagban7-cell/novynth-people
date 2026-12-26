// routes/employee.routes.js
// Maps URLs to controller functions, with auth + validation.

const express = require('express');
const router = express.Router();

const c = require('../controllers/employee.controller');
const csv = require('../controllers/employeeCsv.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createEmployeeSchema, updateEmployeeSchema, listQuerySchema } = require('../validators/employee.validators');
const { importSchema } = require('../validators/employeeCsv.validators');

// Only Super Admins and HR Admins may manage employees.
const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// NOTE: '/me', '/export' and '/import' must be declared BEFORE '/:id',
// otherwise Express would treat those words as an employee id.
router.get('/me', protect, c.getMe);
router.get('/export', protect, adminOnly, csv.exportCsv);
router.post('/import', protect, adminOnly, validate(importSchema), csv.importCsv);

router.post('/', protect, adminOnly, validate(createEmployeeSchema), c.create);
router.get('/', protect, adminOnly, validate(listQuerySchema, 'query'), c.list);
router.get('/:id', protect, c.getOne);
router.put('/:id', protect, adminOnly, validate(updateEmployeeSchema), c.update);
router.delete('/:id', protect, adminOnly, c.remove);

module.exports = router;
