// routes/index.js
// Central place that mounts all feature routers onto the /api path.

const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const employeeRoutes = require('./employee.routes');
const departmentRoutes = require('./department.routes');
const attendanceRoutes = require('./attendance.routes');
const leaveRoutes = require('./leave.routes');
const notificationRoutes = require('./notification.routes');
const analyticsRoutes = require('./analytics.routes');
const auditLogRoutes = require('./auditLog.routes');
const announcementRoutes = require('./announcement.routes');
const { calendarRouter, holidayRouter } = require('./calendar.routes');
const documentRoutes = require('./document.routes');
const reportRoutes = require('./report.routes');

// Health check (no login needed)
router.use('/health', healthRoutes);

// Authentication
router.use('/auth', authRoutes);

// Employees (includes CSV export and import)
router.use('/employees', employeeRoutes);

// Departments
router.use('/departments', departmentRoutes);

// Attendance
router.use('/attendance', attendanceRoutes);

// Leave requests
router.use('/leaves', leaveRoutes);

// Notifications
router.use('/notifications', notificationRoutes);

// Dashboard analytics
router.use('/analytics', analyticsRoutes);

// Audit log (Super Admin only)
router.use('/audit', auditLogRoutes);

// Company announcements
router.use('/announcements', announcementRoutes);

// Leave calendar and public holidays
router.use('/calendar', calendarRouter);
router.use('/holidays', holidayRouter);

// Employee documents (private storage)
router.use('/documents', documentRoutes);

// Reports (admin only): attendance, leave, employee directory
router.use('/reports', reportRoutes);

module.exports = router;
