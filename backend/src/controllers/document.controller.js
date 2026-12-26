// controllers/document.controller.js
const fs = require('fs');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const { logAction } = require('../services/audit.service');
const service = require('../services/document.service');

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ApiError(400, 'Invalid document id.');
  return id;
}

const list = asyncHandler(async (req, res) => {
  const result = await service.listDocuments(req.user, req.query);
  res.json({ success: true, data: result });
});

const upload = asyncHandler(async (req, res) => {
  const doc = await service.uploadDocument(req.user, req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPLOAD',
    entity: 'Document',
    entityId: doc.id,
    description: `Uploaded document: ${doc.title}`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Document uploaded', data: doc });
});

const download = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const file = await service.getDownload(req.user, id);

  await logAction({
    userId: req.user.id,
    action: 'DOWNLOAD',
    entity: 'Document',
    entityId: id,
    description: `Downloaded document: ${file.title}`,
    ipAddress: req.ip,
  });

  // Ask the browser to download the file, with a safe ASCII name
  const safeName = file.fileName.replace(/[^\w.\- ]/g, '_');
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  fs.createReadStream(file.filePath).pipe(res);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const doc = await service.updateDocument(id, req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPDATE',
    entity: 'Document',
    entityId: id,
    description: `Updated document: ${doc.title} (${doc.status})`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Document updated', data: doc });
});

module.exports = { list, upload, download, update };
