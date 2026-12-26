// services/document.service.js
// Employee documents, stored in a PRIVATE folder on the server (backend/storage/documents).
// Files are never served as public web addresses. Every download checks the user's permissions first.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const prisma = require('../config/db');
const ApiError = require('../utils/apiError');
const { MAX_FILE_BYTES } = require('../validators/document.validators');

const ADMIN_ROLES = ['SUPER_ADMIN', 'HR_ADMIN'];
const isAdmin = (user) => ADMIN_ROLES.includes(user.role);

const STORAGE_DIR = path.resolve(__dirname, '../../storage/documents');
fs.mkdirSync(STORAGE_DIR, { recursive: true });

// The first bytes of each allowed file type. We check the real contents, not just the file name.
const SIGNATURES = {
  'application/pdf': [Buffer.from('%PDF')],
  'image/png': [Buffer.from([0x89, 0x50, 0x4e, 0x47])],
  'image/jpeg': [Buffer.from([0xff, 0xd8, 0xff])],
};

const EXTENSION = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
};

// What an employee may see: their own documents, plus company-wide active policies
function visibleWhere(user) {
  const policies = { employeeId: null, category: 'POLICY', status: 'ACTIVE' };
  if (!user.employeeId) return policies;
  return {
    OR: [{ employeeId: user.employeeId, status: 'ACTIVE' }, policies],
  };
}

const include = {
  employee: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
  uploadedBy: { select: { firstName: true, lastName: true } },
};

function serialize(d) {
  return {
    id: d.id,
    title: d.title,
    category: d.category,
    status: d.status,
    fileName: d.fileName,
    mimeType: d.mimeType,
    sizeBytes: d.sizeBytes,
    employee: d.employee
      ? { id: d.employee.id, code: d.employee.employeeId, name: `${d.employee.firstName} ${d.employee.lastName}` }
      : null,
    uploadedBy: d.uploadedBy ? `${d.uploadedBy.firstName} ${d.uploadedBy.lastName}` : null,
    createdAt: d.createdAt,
  };
}

async function listDocuments(user, query) {
  let where;
  if (isAdmin(user)) {
    where = {};
    if (query.status && query.status !== 'all') where.status = query.status;
    if (!query.status) where.status = 'ACTIVE';
    if (query.employeeId) where.employeeId = query.employeeId;
  } else {
    where = visibleWhere(user);
  }
  if (query.category) where.category = query.category;

  const skip = (query.page - 1) * query.limit;
  const [rows, total] = await Promise.all([
    prisma.document.findMany({ where, skip, take: query.limit, orderBy: { createdAt: 'desc' }, include }),
    prisma.document.count({ where }),
  ]);

  return {
    items: rows.map(serialize),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

async function uploadDocument(user, data) {
  // The file must match its declared type (its first bytes must match)
  const buffer = Buffer.from(data.contentBase64, 'base64');
  if (buffer.length === 0) throw new ApiError(400, 'The file is empty.');
  if (buffer.length > MAX_FILE_BYTES) throw new ApiError(400, 'The file is too large. The limit is 5 MB.');

  const signatures = SIGNATURES[data.mimeType] || [];
  const matches = signatures.some((sig) => buffer.subarray(0, sig.length).equals(sig));
  if (!matches) throw new ApiError(400, 'The file contents do not match its type.');

  if (data.employeeId) {
    const emp = await prisma.employee.findUnique({ where: { id: data.employeeId }, select: { id: true } });
    if (!emp) throw new ApiError(400, 'The selected employee does not exist.');
  }

  const storageName = `${crypto.randomUUID()}${EXTENSION[data.mimeType]}`;
  fs.writeFileSync(path.join(STORAGE_DIR, storageName), buffer, { flag: 'wx' });

  const created = await prisma.document.create({
    data: {
      title: data.title,
      category: data.category,
      employeeId: data.employeeId || null,
      fileName: data.fileName.slice(0, 200),
      mimeType: data.mimeType,
      sizeBytes: buffer.length,
      storageName,
      uploadedById: user.id,
    },
    include,
  });
  return serialize(created);
}

// Checks permission and returns the file location (used by the download route)
async function getDownload(user, id) {
  const where = { id };
  if (!isAdmin(user)) Object.assign(where, visibleWhere(user));
  const doc = await prisma.document.findFirst({ where });
  if (!doc) throw new ApiError(404, 'Document not found.');

  const filePath = path.join(STORAGE_DIR, path.basename(doc.storageName));
  if (!fs.existsSync(filePath)) throw new ApiError(404, 'The file is missing from storage.');
  return { filePath, fileName: doc.fileName, mimeType: doc.mimeType, id: doc.id, title: doc.title };
}

async function updateDocument(id, data) {
  const existing = await prisma.document.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ApiError(404, 'Document not found.');

  const updated = await prisma.document.update({
    where: { id },
    data: {
      title: data.title,
      category: data.category,
      status: data.archived === undefined ? undefined : data.archived ? 'ARCHIVED' : 'ACTIVE',
    },
    include,
  });
  return serialize(updated);
}

module.exports = { listDocuments, uploadDocument, getDownload, updateDocument, serialize };
