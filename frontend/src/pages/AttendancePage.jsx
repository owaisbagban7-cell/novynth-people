// pages/AttendancePage.jsx
// Employees: check in / check out and see their own history.
// Admins: see the whole company for any day, and record or correct attendance.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast, Modal, Badge, PageHeader, EmptyState, Pagination, Spinner, ErrorBox, Avatar } from '../components/ui.jsx';
import { fmtDate, fmtTime, todayIso, label } from '../utils/format.js';

const STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'HALF_DAY', 'LEAVE'];
const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];

// ================= EMPLOYEE VIEW =================
function EmployeeAttendance({ user }) {
  const toast = useToast();
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [t, h] = await Promise.all([api('/attendance/today'), api('/attendance/me')]);
      setToday(t.data);
      setHistory(h.data);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function act(path) {
    setBusy(true);
    try {
      const res = await api(path, { method: 'POST' });
      toast(res.message);
      await refresh();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const counts = history.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {});

  return (
    <>
      <PageHeader title="My attendance" subtitle={`Hi ${user.firstName}, record your working day here.`} />

      <div className="grid-2">
        <div className="card hero-card">
          <div className="muted small">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <div className="big-time">{today?.checkIn ? fmtTime(today.checkIn) : '--:--'}</div>
          <div className="muted">{today?.checkIn ? 'Checked in' : 'Not checked in yet'}</div>
          {today?.checkOut && <div className="muted small">Checked out at {fmtTime(today.checkOut)}</div>}
          {today && <div style={{ marginTop: 10 }}><Badge value={today.status} /></div>}
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn btn-primary" disabled={busy || loading || !!today?.checkIn} onClick={() => act('/attendance/check-in')}>
              Check in
            </button>
            <button className="btn btn-outline" disabled={busy || loading || !today?.checkIn || !!today?.checkOut} onClick={() => act('/attendance/check-out')}>
              Check out
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Last 30 days</h3>
          <div className="mini-stats">
            {STATUSES.map((s) => (
              <div key={s} className="mini-stat">
                <div className="mini-value">{counts[s] || 0}</div>
                <Badge value={s} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card table-card" style={{ marginTop: 18 }}>
        <h3 style={{ padding: '4px 4px 12px' }}>History</h3>
        {loading ? (
          <Spinner />
        ) : history.length === 0 ? (
          <EmptyState title="No records yet" text="Your attendance will appear here after your first check-in." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Check in</th><th>Check out</th><th>Status</th></tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id}>
                    <td>{fmtDate(r.date)}</td>
                    <td>{fmtTime(r.checkIn)}</td>
                    <td>{fmtTime(r.checkOut)}</td>
                    <td><Badge value={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ================= ADMIN: record or correct one day =================
function AttendanceModal({ record, employees, date, onClose, onSaved }) {
  const [employeeId, setEmployeeId] = useState(record ? String(record.employeeId) : '');
  const [status, setStatus] = useState(record?.status || 'PRESENT');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (record) {
        await api(`/attendance/${record.id}`, { method: 'PUT', body: { status } });
      } else {
        await api('/attendance/mark', { method: 'POST', body: { employeeId: Number(employeeId), date, status } });
      }
      onSaved('Attendance saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={record ? 'Correct attendance' : 'Record attendance'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="attendance-form" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="attendance-form" className="form" onSubmit={handleSubmit}>
        {record ? (
          <div className="muted">
            {record.employee?.firstName} {record.employee?.lastName} · {fmtDate(record.date)}
          </div>
        ) : (
          <label>
            Employee
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
              <option value="">Choose…</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeId})</option>)}
            </select>
          </label>
        )}
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </label>
        {!record && <div className="muted small">Date: {fmtDate(date)}</div>}
        <ErrorBox message={error} />
      </form>
    </Modal>
  );
}

// ================= ADMIN VIEW =================
function AdminAttendance() {
  const toast = useToast();
  const [date, setDate] = useState(todayIso());
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null); // null | { record: null } | { record }

  useEffect(() => {
    api('/employees?limit=100').then((res) => setEmployees(res.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ date, page, limit: 15 });
    if (status) params.set('status', status);
    try {
      const [s, list] = await Promise.all([api(`/attendance/summary?date=${date}`), api(`/attendance?${params}`)]);
      setSummary(s.data);
      setRows(list.data);
      setPagination(list.pagination);
    } catch (err) {
      toast(err.message, 'error');
    }
  }, [date, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="See who is in today and record or correct any day."
        actions={
          <button className="btn btn-primary" onClick={() => setModal({ record: null })}>
            Record attendance
          </button>
        }
      />

      <div className="toolbar">
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>

      <div className="stat-grid">
        {STATUSES.map((s) => (
          <div key={s} className="card stat-card compact">
            <div>
              <div className="muted small">{label(s)}</div>
              <div className="stat-value">{summary ? summary[s] : '—'}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card table-card">
        {rows.length === 0 ? (
          <EmptyState title="No records for this day" text="Pick another date, or record attendance above." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>ID</th><th>Check in</th><th>Check out</th><th>Status</th><th className="right">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="person">
                        <Avatar first={r.employee.firstName} last={r.employee.lastName} size={32} />
                        <strong>{r.employee.firstName} {r.employee.lastName}</strong>
                      </div>
                    </td>
                    <td className="mono">{r.employee.employeeId}</td>
                    <td>{fmtTime(r.checkIn)}</td>
                    <td>{fmtTime(r.checkOut)}</td>
                    <td><Badge value={r.status} /></td>
                    <td className="right">
                      <button className="icon-btn" title="Correct" onClick={() => setModal({ record: r })}>
                        ✎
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

      {modal && (
        <AttendanceModal
          record={modal.record}
          employees={employees}
          date={date}
          onClose={() => setModal(null)}
          onSaved={(msg) => { toast(msg); setModal(null); load(); }}
        />
      )}
    </>
  );
}

export default function AttendancePage() {
  const { user } = useAuth();
  return ADMIN.includes(user.role) ? <AdminAttendance /> : <EmployeeAttendance user={user} />;
}
