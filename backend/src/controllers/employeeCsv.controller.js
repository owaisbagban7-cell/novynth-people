// controllers/employeeCsv.controller.js
// Handles the CSV export download and the CSV import upload.

const asyncHandler = require('../utils/asyncHandler');
const { exportEmployees, importEmployees } = require('../services/employeeCsv.service');
const { logAction } = require('../services/audit.service');

const exportCsv = asyncHandler(async (req, res) => {
  const csv = await exportEmployees();
  // \uFEFF tells Excel the file is UTF-8, so Indian names display correctly
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="novynth-employees.csv"');
  res.send('\uFEFF' + csv);
});

const importCsv = asyncHandler(async (req, res) => {
  const result = await importEmployees(req.body.csv);
  await logAction({
    userId: req.user.id,
    action: 'IMPORT',
    entity: 'Employee',
    description: `CSV import: ${result.created} created, ${result.failed.length} failed`,
    ipAddress: req.ip,
  });
  res.status(result.created > 0 ? 201 : 400).json({
    success: result.created > 0,
    message: `Imported ${result.created} employee(s). ${result.failed.length} row(s) could not be imported.`,
    data: result,
  });
});

module.exports = { exportCsv, importCsv };
