// pages/DocumentsPage.jsx
// Employee documents. Admins upload, edit and archive. Employees see their own files and company policies.
// Files are downloaded through the server, so private files are never public links.

import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from '../components/Icons.jsx';
import { EmptyState, ErrorBox, Modal, PageHeader, Pagination, Spinner, useToast } from '../components/ui.jsx';
import { fmtDateTime, label } from '../utils/format.js';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];
const CATEGORIES = ['CONTRACT', 'IDENTITY', 'CERTIFICATE', 'POLICY', 'OFFER_LETTER', 'OTHER'];
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Reads a file and returns just the base64 part (without the "data:...;base64," prefix)
function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

// ---------- Upload form (admins only) ----------
function UploadModal({ employees, onClose, onSaved }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('OTHER');
  const [target, setTarget] = useState(''); // '' = company-wide, otherwise employee id
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function pickFile(e) {
    const f = e.target.files[0] || null;
    setError('');
    if (f && f.size > MAX_BYTES) {
      setError('This file is larger than 5 MB.');
      setFile(null);
      e.target.value = '';
      return;
    }
    if (f && !ALLOWED_TYPES.includes(f.type)) {
      setError('Only PDF, PNG or JPG files are allowed.');
      setFile(null);
      e.target.value = '';
      return;
    }
    setFile(f);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError('Choose a file first.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const contentBase64 = await readAsBase64(file);
      const res = await api('/documents', {
        method: 'POST',
        body: {
          title,
          category,
          employeeId: target ? Number(target) : null,
          fileName: file.name,
          mimeType: file.type,
          contentBase64,
        },
      });
      toast(res.message);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Upload a document"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button form="upload-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Uploading…' : 'Upload'}
          </button>
        </>
      }
    >
      <form id="upload-form" className="form" onSubmit={handleSubmit}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Employment contract 2027" required maxLength={150} />
        </label>
        <div className="form-grid">
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
            </select>
          </label>
          <label>
            Belongs to
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Company-wide (everyone)</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          File (PDF, PNG or JPG, up to 5 MB)
          <input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={pickFile} required />
        </label>
        {file && <div className="small muted">Selected: {file.name} ({formatSize(file.size)})</div>}
        {error && <div className="alert alert-error">{error}</div>}
      </form>
    </Modal>
  );
}

// ---------- The page ----------
export default function DocumentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdminUser = ADMIN.includes(user.role);

  const [tab, setTab] = useState('ACTIVE');
  const [category, setCategory] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (category) params.set('category', category);
    if (isAdminUser) {
      params.set('status', tab);
      if (employeeFilter) params.set('employeeId', employeeFilter);
    }
    api(`/documents?${params}`)
      .then((res) => { setData(res.data); setError(''); })
      .catch((err) => setError(err.message));
  }, [page, category, tab, employeeFilter, isAdminUser]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  useEffect(() => {
    if (isAdminUser) api('/employees?limit=100').then((res) => setEmployees(res.data)).catch(() => {});
  }, [isAdminUser]);

  async function download(doc) {
    try {
      await downloadFile(`/documents/${doc.id}/download`, doc.fileName);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function toggleArchive(doc) {
    try {
      const res = await api(`/documents/${doc.id}`, { method: 'PUT', body: { archived: doc.status === 'ACTIVE' } });
      toast(res.message);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <PageHeader
        title="Documents"
        subtitle={isAdminUser ? 'Contracts, certificates and policies. Files are stored privately.' : 'Your documents and company policies.'}
        actions={
          isAdminUser && (
            <button className="btn btn-primary" onClick={() => setUploading(true)}>
              <Icon name="upload" size={16} /> Upload document
            </button>
          )
        }
      />

      {isAdminUser && (
        <div className="tabs" role="tablist">
          {[{ id: 'ACTIVE', label: 'Active' }, { id: 'ARCHIVED', label: 'Archived' }, { id: 'all', label: 'All' }].map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setPage(1); }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="toolbar">
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} style={{ width: 200 }} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
        </select>
        {isAdminUser && (
          <select value={employeeFilter} onChange={(e) => { setEmployeeFilter(e.target.value); setPage(1); }} style={{ width: 240 }} aria-label="Filter by employee">
            <option value="">All employees</option>
            {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
          </select>
        )}
      </div>

      {error && <ErrorBox message={error} />}
      {!data && !error && <Spinner />}

      {data && data.items.length === 0 && (
        <div className="card">
          <EmptyState
            title="No documents found"
            text={isAdminUser ? 'Upload a contract, certificate or policy with the button above.' : 'Documents shared with you will appear here.'}
          />
        </div>
      )}

      {data && data.items.length > 0 && (
        <div className="card table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Category</th>
                  <th>Belongs to</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="person">
                        <span className="stat-icon" style={{ width: 34, height: 34 }}><Icon name="inbox" size={16} /></span>
                        <div style={{ minWidth: 0 }}>
                          <strong className="ellipsis">{d.title}</strong>
                          <div className="small muted ellipsis">{d.fileName}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge">{label(d.category)}</span></td>
                    <td>{d.employee ? `${d.employee.name}` : <span className="muted">Company-wide</span>}</td>
                    <td className="nowrap">{formatSize(d.sizeBytes)}</td>
                    <td className="nowrap">{fmtDateTime(d.createdAt)}</td>
                    <td className="right">
                      <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => download(d)}>
                          <Icon name="download" size={14} /> Download
                        </button>
                        {isAdminUser && (
                          <button className="btn btn-glass btn-sm" onClick={() => toggleArchive(d)}>
                            {d.status === 'ACTIVE' ? 'Archive' : 'Restore'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </div>
      )}

      {uploading && (
        <UploadModal
          employees={employees}
          onClose={() => setUploading(false)}
          onSaved={() => { setUploading(false); setReloadKey((k) => k + 1); }}
        />
      )}
    </>
  );
}
