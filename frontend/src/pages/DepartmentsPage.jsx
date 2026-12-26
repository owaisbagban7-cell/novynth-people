// pages/DepartmentsPage.jsx
// Everyone can see departments. Only admins can add, edit or delete them.

import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast, Modal, ConfirmModal, PageHeader, EmptyState, Spinner, ErrorBox } from '../components/ui.jsx';
import { Icon } from '../components/Icons.jsx';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];

function DepartmentModal({ department, onClose, onSaved }) {
  const isEdit = Boolean(department);
  const [name, setName] = useState(department?.name || '');
  const [description, setDescription] = useState(department?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { name, description };
      if (isEdit) await api(`/departments/${department.id}`, { method: 'PUT', body });
      else await api('/departments', { method: 'POST', body });
      onSaved(isEdit ? 'Department updated' : 'Department created');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? 'Edit department' : 'New department'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="department-form" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="department-form" className="form" onSubmit={handleSubmit}>
        <label>
          Department name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={50} />
        </label>
        <label>
          Description (optional)
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={255} />
        </label>
        <ErrorBox message={error} />
      </form>
    </Modal>
  );
}

export default function DepartmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = ADMIN.includes(user.role);

  const [departments, setDepartments] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function load() {
    api('/departments')
      .then((res) => setDepartments(res.data))
      .catch((err) => setLoadError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    setDeleteBusy(true);
    try {
      await api(`/departments/${deleting.id}`, { method: 'DELETE' });
      toast('Department deleted');
      setDeleting(null);
      load();
    } catch (err) {
      toast(err.message, 'error'); // e.g. "still has employees"
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  const biggest = Math.max(1, ...(departments || []).map((d) => d._count.employees));

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle="How the company is organised into teams."
        actions={
          isAdmin && (
            <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}>
              <Icon name="plus" size={16} /> New department
            </button>
          )
        }
      />

      <ErrorBox message={loadError} />
      {!departments && !loadError && <Spinner />}

      {departments && departments.length === 0 && (
        <EmptyState title="No departments yet" text="Create your first department to start organising people." />
      )}

      {departments && departments.length > 0 && (
        <div className="dept-grid">
          {departments.map((d) => {
            const count = d._count.employees;
            return (
              <div key={d.id} className="card dept-card">
                <div className="dept-top">
                  <span className="dept-icon"><Icon name="building" size={20} /></span>
                  {isAdmin && (
                    <div className="row">
                      <button className="icon-btn" title="Edit" onClick={() => { setEditing(d); setShowForm(true); }}>
                        <Icon name="edit" />
                      </button>
                      <button className="icon-btn danger" title="Delete" onClick={() => setDeleting(d)}>
                        <Icon name="trash" />
                      </button>
                    </div>
                  )}
                </div>
                <h3>{d.name}</h3>
                <p className="muted small dept-desc">{d.description || 'No description yet.'}</p>
                <div className="dept-meta">
                  <span><strong>{count}</strong> {count === 1 ? 'person' : 'people'}</span>
                </div>
                <div className="progress"><span style={{ width: `${(count / biggest) * 100}%` }} /></div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <DepartmentModal
          department={editing}
          onClose={() => setShowForm(false)}
          onSaved={(msg) => { toast(msg); setShowForm(false); load(); }}
        />
      )}

      {deleting && (
        <ConfirmModal
          title="Delete department?"
          message={`"${deleting.name}" will be removed. This only works when it has no employees.`}
          confirmLabel="Delete"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
