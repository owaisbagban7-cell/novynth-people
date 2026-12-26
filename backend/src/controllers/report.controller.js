// controllers/report.controller.js
const asyncHandler = require('../utils/asyncHandler');
const { escapeCsv } = require('../utils/csv');
const { logAction } = require('../services/audit.service');
const { buildReport } = require('../services/report.service');

const run = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const query = req.query;
  const report = await buildReport(type, query);

  await logAction({
    userId: req.user.id,
    action: 'EXPORT',
    entity: 'Report',
    description: `Ran ${report.title} (${query.from} to ${query.to}, ${query.format})`,
    ipAddress: req.ip,
  });

  if (query.format === 'csv') {
    const header = report.columns.map((c) => escapeCsv(c.label)).join(',');
    const lines = report.rows.map((r) => report.columns.map((c) => escapeCsv(r[c.key])).join(','));
    // \uFEFF tells Excel the file is UTF-8 so names display correctly
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="novynth-${type}-${query.from}-to-${query.to}.csv"`);
    return res.send(csv);
  }

  res.json({ success: true, data: { type, from: query.from, to: query.to, ...report } });
});

module.exports = { run };
