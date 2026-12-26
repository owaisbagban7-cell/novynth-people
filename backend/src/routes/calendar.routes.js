// routes/calendar.routes.js
// Two small routers in one file: the leave calendar, and public holidays.
const express = require('express');

const c = require('../controllers/calendar.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { rangeQuerySchema, createHolidaySchema } = require('../validators/calendar.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

const calendarRouter = express.Router();
calendarRouter.get('/', protect, validate(rangeQuerySchema, 'query'), c.calendar);

const holidayRouter = express.Router();
holidayRouter.get('/', protect, c.holidays);
holidayRouter.post('/', protect, adminOnly, validate(createHolidaySchema), c.createHoliday);
holidayRouter.delete('/:id', protect, adminOnly, c.removeHoliday);

module.exports = { calendarRouter, holidayRouter };
