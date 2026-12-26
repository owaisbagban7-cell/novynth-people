// pages/AnnouncementsPage.jsx
// Company announcements.
// Admins: publish, edit, archive and see how many people have read each one.
// Employees: read announcements meant for them, and mark them as read.
// Also exports LatestAnnouncements, a small card for the dashboard.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from '../components/Icons.jsx';
import { EmptyState, ErrorBox, Modal, PageHeader, Pagination, Spinner, useToast } from '../components/ui.jsx';
import { fmtDateTime } from '../utils/format.js';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];

const ADMIN_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'expired', label: 'Expired' },
  { id: 'archived', label: 'Archived' },
  { id: 'all', label: 'All' },
];

const EMPLOYEE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
];

// Turns a datetime-local value (for example 2027-01-05T10:00) into an ISO string
const toIso = (value) => (value ? new Date(value).toISOString() : null);

// Shows a stored date in the format a datetime-local input expects
function toLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Works out the status of an announcement, for the badge
function statusOf(a) {
  const now = Date.now();
  if (a.archived) return { label: 'Archived', tone: 'badge' };
  if (new Date(a.publishAt).getTime() > now) return { label: 'Scheduled', tone: 'badge badge-leave' };
  if (a.expiresAt && new Date(a.expiresAt).getTime() <= now) return { label: 'Expired', tone: 'badge badge-absent' };
  return { label: 'Live', tone: 'badge badge-active' };
}

function audienceLabel(a) {
  if (a.audience === 'ALL') return 'All staff';
  const names = a.departments.map((d) => d.name);
  return names.length ? names.join(', ') : 'Selected departments';
}

// ---------- Create / edit form ----------
function AnnouncementForm({ initial, departments, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(initial);
  const [form, setForm] = useState({
    title: initial?.title || '',
    body: initial?.body || '',
    audience: initial?.audience || 'ALL',
    departmentIds: initial?.departmentIds || [],
    publishAt: initial ? toLocalInput(initial.publishAt) : toLocalInput(new Date()),
    expiresAt: initial ? toLocalInput(initial.expiresAt) : '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function toggleDept(id) {
    setForm((f) => ({
      ...f,
      departmentIds: f.departmentIds.includes(id)
        ? f.departmentIds.filter((d) => d !== id)
        : [...f.departmentIds, id],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const body = {
      title: form.title,
      body: form.body,
      audience: form.audience,
      departmentIds: form.audience === 'DEPARTMENTS' ? form.departmentIds : [],
    };
    if (form.publishAt) body.publishAt = toIso(form.publishAt);
    // Editing: an empty expiry clears it. Creating: an empty expiry is simply left out.
    if (editing) body.expiresAt = toIso(form.expiresAt);
    else if (form.expiresAt) body.expiresAt = toIso(form.expiresAt);

    try {
      const res = editing
        ? await api(`/announcements/${initial.id}`, { method: 'PUT', body })
        : await api('/announcements', { method: 'POST', body });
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
      title={editing ? 'Edit announcement' : 'New announcement'}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button form="announcement-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Publish'}
          </button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={handleSubmit} className="form">
        <label>
          Title
          <input value={form.title} onChange={set('title')} placeholder="e.g. Office closed on Friday" required maxLength={150} />
        </label>
        <label>
          Message
          <textarea rows={5} value={form.body} onChange={set('body')} placeholder="Write the full announcement here" required maxLength={5000} />
        </label>

        <div className="form-grid">
          <label>
            Who should see it
            <select value={form.audience} onChange={set('audience')}>
              <option value="ALL">All staff</option>
              <option value="DEPARTMENTS">Selected departments</option>
            </select>
          </label>
          <label>
            Publish on
            <input type="datetime-local" value={form.publishAt} onChange={set('publishAt')} />
          </label>
          <label className="span-2">
            Expires on (optional)
            <input type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} />
          </label>
        </div>

        {form.audience === 'DEPARTMENTS' && (
          <div>
            <div className="small muted" style={{ marginBottom: 8 }}>Choose departments</div>
            <div className="row" style={{ gap: 8 }}>
              {departments.map((d) => {
                const on = form.departmentIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    className={`demo-chip ${on ? 'chip-on' : ''}`}
                    onClick={() => toggleDept(d.id)}
                    aria-pressed={on}
                    style={on ? { borderColor: 'var(--primary)', color: 'var(--primary)', background: 'var(--primary-soft)' } : undefined}
                  >
                    {on ? '✓ ' : ''}{d.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}
      </form>
    </Modal>
  );
}

// ---------- One announcement ----------
function AnnouncementCard({ a, isAdminUser, onEdit, onToggleArchive, onRead }) {
  const status = statusOf(a);
  const unread = !isAdminUser && !a.readByMe;
  return (
    <div className={`card notif ${unread ? 'unread' : ''}`} style={{ flexDirection: 'column', gap: 10 }}>
      <div className="row" style={{ justifyContent: 'space-between', width: '100%', flexWrap: 'nowrap' }}>
        <div style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 8 }}>
            <strong style={{ fontSize: 15 }}>{a.title}</strong>
            {isAdminUser && <span className={status.tone}>{status.label}</span>}
            {!isAdminUser && unread && <span className="badge badge-leave">New</span>}
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            {audienceLabel(a)} · Published {fmtDateTime(a.publishAt)}
            {a.expiresAt && ` · Expires ${fmtDateTime(a.expiresAt)}`}
            {isAdminUser && a.createdBy && ` · By ${a.createdBy}`}
          </div>
        </div>
        {isAdminUser && (
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <button className="btn btn-outline btn-sm" onClick={() => onEdit(a)}>
              <Icon name="edit" size={14} /> Edit
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => onToggleArchive(a)}>
              {a.archived ? 'Restore' : 'Archive'}
            </button>
          </div>
        )}
      </div>

      <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-2)' }}>{a.body}</p>

      <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
        {isAdminUser ? (
          <span className="small muted">{a.readCount ?? 0} {a.readCount === 1 ? 'person has' : 'people have'} read this</span>
        ) : a.readByMe ? (
          <span className="small muted">✓ Read</span>
        ) : (
          <button className="btn btn-primary btn-sm" onClick={() => onRead(a)}>Mark as read</button>
        )}
      </div>
    </div>
  );
}

// ---------- The page ----------
export default function AnnouncementsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdminUser = ADMIN.includes(user.role);
  const tabs = isAdminUser ? ADMIN_TABS : EMPLOYEE_TABS;

  const [tab, setTab] = useState(tabs[0].id);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, object = edit
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (isAdminUser) params.set('status', tab);
    api(`/announcements?${params}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [page, tab, isAdminUser]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  useEffect(() => {
    if (isAdminUser) {
      api('/departments').then((res) => setDepartments(res.data)).catch(() => {});
    }
  }, [isAdminUser]);

  function refresh() {
    setEditing(null);
    setReloadKey((k) => k + 1);
  }

  async function toggleArchive(a) {
    try {
      const res = await api(`/announcements/${a.id}`, { method: 'PUT', body: { archived: !a.archived } });
      toast(res.message);
      refresh();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function markRead(a) {
    try {
      await api(`/announcements/${a.id}/read`, { method: 'POST' });
      setData((d) => d && { ...d, items: d.items.map((x) => (x.id === a.id ? { ...x, readByMe: true } : x)) });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // Employees: "Unread" tab filters on the current page
  const items = data?.items || [];
  const shown = !isAdminUser && tab === 'unread' ? items.filter((a) => !a.readByMe) : items;

  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle={isAdminUser ? 'Publish company news and track who has read it.' : 'News and updates from your company.'}
        actions={
          isAdminUser && (
            <button className="btn btn-primary" onClick={() => setEditing({})}>
              <Icon name="plus" size={16} /> New announcement
            </button>
          )
        }
      />

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => { setTab(t.id); setPage(1); }}
            role="tab"
            aria-selected={tab === t.id}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <ErrorBox message={error} />}
      {!data && !error && <Spinner />}

      {data && shown.length === 0 && (
        <div className="card">
          <EmptyState
            title={tab === 'unread' ? 'You are all caught up' : 'No announcements here'}
            text={isAdminUser ? 'Publish one with the button above.' : 'New announcements from your company will appear here.'}
          />
        </div>
      )}

      {data && shown.length > 0 && (
        <div className="notif-list">
          {shown.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              isAdminUser={isAdminUser}
              onEdit={(item) => setEditing(item)}
              onToggleArchive={toggleArchive}
              onRead={markRead}
            />
          ))}
        </div>
      )}

      <Pagination pagination={data?.pagination} onChange={setPage} />

      {editing && (
        <AnnouncementForm
          initial={editing.id ? editing : null}
          departments={departments}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      )}
    </>
  );
}

// ---------- Small card for the dashboard ----------
export function LatestAnnouncements() {
  const { user } = useAuth();
  const isAdminUser = ADMIN.includes(user.role);
  const [items, setItems] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams({ limit: '3' });
    if (isAdminUser) params.set('status', 'active');
    api(`/announcements?${params}`)
      .then((res) => setItems(res.data.items))
      .catch(() => setItems([]));
  }, [isAdminUser]);

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div className="chart-head">
        <h3>Latest announcements</h3>
        <Link to="/announcements" className="small" style={{ fontWeight: 600 }}>View all</Link>
      </div>
      {!items && <Spinner />}
      {items && items.length === 0 && (
        <div className="muted small">Nothing new right now.</div>
      )}
      {items && items.length > 0 && (
        <div className="form" style={{ gap: 10 }}>
          {items.map((a) => (
            <div key={a.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div className="ellipsis" style={{ fontWeight: 600, color: 'var(--text)' }}>{a.title}</div>
                <div className="small muted">{fmtDateTime(a.publishAt)}</div>
              </div>
              {!isAdminUser && !a.readByMe && <span className="badge badge-leave">New</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
