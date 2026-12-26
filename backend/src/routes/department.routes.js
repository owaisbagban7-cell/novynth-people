// routes/department.routes.js
const express = require('express');
const router = express.Router();

const c = require('../controllers/department.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createDepartmentSchema, updateDepartmentSchema } = require('../validators/department.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

router.post('/', protect, adminOnly, validate(createDepartmentSchema), c.create);
router.get('/', protect, c.list);
router.get('/:id', protect, c.getOne);
router.put('/:id', protect, adminOnly, validate(updateDepartmentSchema), c.update);
router.delete('/:id', protect, adminOnly, c.remove);

module.exports = router;
