// pages/EmployeesPage.jsx
// Full employee management: search, filter, add, edit, delete, CSV import and export.

import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '../api/client.js';
import { useToast, Modal, ConfirmModal, Avatar, Badge, PageHeader, EmptyState, Pagination, Spinner, ErrorBox } from '../components/ui.jsx';
import { Icon } from '../components/Icons.jsx';
import { toDateInput, label } from '../utils/format.js';

const TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'];
const STATUSES = ['ACTIVE', 'PROBATION', 'ON_LEAVE', 'TERMINATED'];
const LOCATIONS = ['ON_SITE', 'REMOTE', 'HYBRID'];

// ---------- Add / edit form (shown in a pop-up) ----------
function EmployeeModal({ employee, departments, onClose, onSaved }) {
  const isEdit = Boolean(employee);
  const [form, setForm] = useState({
    firstName: employee?.firstName || '',
    lastName: employee?.lastName || '',
    email: employee?.email || '',
    phone: employee?.phone || '',
    departmentId: employee?.departmentId ? String(employee.departmentId) : '',
    jobTitle: employee?.jobTitle || '',
    employmentType: employee?.employmentType || 'FULL_TIME',
    joiningDate: employee?.joiningDate ? toDateInput(employee.joiningDate) : '',
    employmentStatus: employee?.employmentStatus || 'ACTIVE',
    workLocation: employee?.workLocation || 'ON_SITE',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.departmentId) return setError('Please choose a department.');

    const body = { ...form, departmentId: Number(form.departmentId) };
    setSaving(true);
    try {
      if (isEdit) {
        await api(`/employees/${employee.id}`, { method: 'PUT', body });
        onSaved('Employee updated');
      } else {
        await api('/employees', { method: 'POST', body });
        onSaved('Employee added');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      wide
      title={isEdit ? `Edit ${employee.firstName} ${employee.lastName}` : 'Add a new employee'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="employee-form" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add employee'}
          </button>
        </>
      }
    >
      <form id="employee-form" className="form-grid" onSubmit={handleSubmit}>
        <label>First name<input value={form.firstName} onChange={set('firstName')} required /></label>
        <label>Last name<input value={form.lastName} onChange={set('lastName')} required /></label>
        <label>Work email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>Phone<input value={form.phone} onChange={set('phone')} placeholder="+91 90000 00000" required /></label>
        <label>
          Department
          <select value={form.departmentId} onChange={set('departmentId')} required>
            <option value="">Choose…</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label>Job title<input value={form.jobTitle} onChange={set('jobTitle')} required /></label>
        <label>
          Employment type
          <select value={form.employmentType} onChange={set('employmentType')}>
            {TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
          </select>
        </label>
        <label>Joining date<input type="date" value={form.joiningDate} onChange={set('joiningDate')} required /></label>
        <label>
          Status
          <select value={form.employmentStatus} onChange={set('employmentStatus')}>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </label>
        <label>
          Work location
          <select value={form.workLocation} onChange={set('workLocation')}>
            {LOCATIONS.map((l) => <option key={l} value={l}>{label(l)}</option>)}
          </select>
        </label>
        <div className="span-2"><ErrorBox message={error} /></div>
      </form>
    </Modal>
  );
}

// ---------- CSV import (pop-up) ----------
function ImportModal({ onClose, onDone }) {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setCsv(String(reader.result));
    reader.readAsText(file);
  }

  async function handleImport() {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await api('/employees/import', { method: 'POST', body: { csv } });
      setResult(res.data);
      onDone(res.message);
    } catch (err) {
      setError(err.message);
      if (err.data) setResult(err.data); // show which rows failed and why
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      wide
      title="Import employees from a CSV file"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          <button className="btn btn-primary" onClick={handleImport} disabled={busy || !csv.trim()}>
            {busy ? 'Importing…' : 'Import'}
          </button>
        </>
      }
    >
      <p className="muted">
        Required columns: <code>firstName, lastName, email, phone, department, jobTitle, employmentType, joiningDate</code>.
        Optional: <code>employmentStatus, workLocation</code>. Department names must match existing departments exactly.
        Dates look like <code>2026-01-15</code>.
      </p>
      <label className="file-drop">
        <Icon name="upload" size={22} />
        <span>{fileName ? `Selected: ${fileName}` : 'Choose a .csv file'}</span>
        <input type="file" accept=".csv,text/csv" onChange={handleFile} hidden />
      </label>
      <label>
        Or paste CSV text
        <textarea rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="firstName,lastName,email,..." />
      </label>

      <ErrorBox message={error} />

      {result && (
        <div className="import-result">
          <div className="row">
            <span className="badge badge-active">{result.created} created</span>
            <span className="badge badge-terminated">{result.failed?.length || 0} failed</span>
          </div>
          {result.failed?.length > 0 && (
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table className="table">
                <thead><tr><th>Line</th><th>Email</th><th>Reason</th></tr></thead>
                <tbody>
                  {result.failed.map((f) => (
                    <tr key={f.line}><td>{f.line}</td><td>{f.email}</td><td>{f.reason}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ---------- The page itself ----------
export default function EmployeesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Wait a moment after typing before searching (so we don't search on every keystroke)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api('/departments').then((res) => setDepartments(res.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (deptFilter) params.set('departmentId', deptFilter);
    if (statusFilter) params.set('employmentStatus', statusFilter);
    try {
      const res = await api(`/employees?${params}`);
      setRows(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, deptFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function handleSaved(message) {
    toast(message);
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function handleDelete() {
    setDeleteBusy(true);
    try {
      await api(`/employees/${deleting.id}`, { method: 'DELETE' });
      toast('Employee deleted');
      setDeleting(null);
      load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleExport() {
    try {
      await downloadFile('/employees/export', 'novynth-employees.csv');
      toast('Employee list downloaded');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Search, add, edit and manage everyone in the company."
        actions={
          <>
            <button className="btn btn-outline" onClick={handleExport}>
              <Icon name="download" size={16} /> Export CSV
            </button>
            <button className="btn btn-outline" onClick={() => setShowImport(true)}>
              <Icon name="upload" size={16} /> Import CSV
            </button>
            <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}>
              <Icon name="plus" size={16} /> Add employee
            </button>
          </>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={16} />
          <input placeholder="Search by name, email or ID…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>

      <div className="card table-card">
        {loading ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState title="No employees found" text="Try a different search, or add a new employee." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID</th>
                  <th>Department</th>
                  <th>Job title</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Location</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className="person">
                        <Avatar first={e.firstName} last={e.lastName} />
                        <div>
                          <div><strong>{e.firstName} {e.lastName}</strong></div>
                          <div className="muted small">{e.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="mono">{e.employeeId}</td>
                    <td>{e.department?.name || '—'}</td>
                    <td>{e.jobTitle}</td>
                    <td className="muted">{label(e.employmentType)}</td>
                    <td><Badge value={e.employmentStatus} /></td>
                    <td className="muted">{label(e.workLocation)}</td>
                    <td className="right">
                      <button className="icon-btn" title="Edit" onClick={() => { setEditing(e); setShowForm(true); }}>
                        <Icon name="edit" />
                      </button>
                      <button className="icon-btn danger" title="Delete" onClick={() => setDeleting(e)}>
                        <Icon name="trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onChange={setPage} />
      </div>

      {showForm && (
        <EmployeeModal
          employee={editing}
          departments={departments}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={handleSaved}
        />
      )}

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onDone={(message) => { toast(message); load(); }}
        />
      )}

      {deleting && (
        <ConfirmModal
          title="Delete employee?"
          message={`${deleting.firstName} ${deleting.lastName} (${deleting.employeeId}) will be removed, along with their attendance and leave history.`}
          confirmLabel="Delete"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
