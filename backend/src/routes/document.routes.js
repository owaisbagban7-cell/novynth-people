// routes/document.routes.js
const express = require('express');
const router = express.Router();

const c = require('../controllers/document.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listQuerySchema, uploadSchema, updateSchema } = require('../validators/document.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// Everyone logged in sees only what they are allowed to (own files and company policies)
router.get('/', protect, validate(listQuerySchema, 'query'), c.list);
router.get('/:id/download', protect, c.download);

// Only HR and Super Admin upload and manage documents
router.post('/', protect, adminOnly, validate(uploadSchema), c.upload);
router.put('/:id', protect, adminOnly, validate(updateSchema), c.update);

module.exports = router;
