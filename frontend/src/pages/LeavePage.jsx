// pages/LeavePage.jsx
// Employees: apply for leave, see status, cancel pending requests.
// Admins: review all requests, approve or reject with an optional note.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast, Modal, Badge, PageHeader, EmptyState, Pagination, Spinner, ErrorBox, Avatar } from '../components/ui.jsx';
import { fmtDate, label, todayIso } from '../utils/format.js';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];
const LEAVE_TYPES = ['ANNUAL', 'SICK', 'PERSONAL', 'MATERNITY', 'UNPAID'];

// ================= EMPLOYEE VIEW =================
function ApplyForm({ onApplied }) {
  const toast = useToast();
  const today = todayIso();
  const [form, setForm] = useState({ leaveType: 'ANNUAL', startDate: today, endDate: today, reason: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api('/leaves', { method: 'POST', body: form });
      toast('Leave request submitted');
      setForm((f) => ({ ...f, reason: '' }));
      onApplied();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Apply for leave</h3>
      <label>
        Leave type
        <select value={form.leaveType} onChange={set('leaveType')}>
          {LEAVE_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <label>From<input type="date" value={form.startDate} onChange={set('startDate')} required /></label>
        <label>To<input type="date" value={form.endDate} min={form.startDate} onChange={set('endDate')} required /></label>
      </div>
      <label>
        Reason (optional)
        <textarea rows={3} value={form.reason} onChange={set('reason')} maxLength={500} placeholder="A short note for your manager" />
      </label>
      <ErrorBox message={error} />
      <button className="btn btn-primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button>
    </form>
  );
}

function EmployeeLeave() {
  const toast = useToast();
  const [requests, setRequests] = useState(null);

  const load = useCallback(() => {
    api('/leaves/me')
      .then((res) => setRequests(res.data))
      .catch((err) => toast(err.message, 'error'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(id) {
    try {
      await api(`/leaves/${id}/cancel`, { method: 'POST' });
      toast('Request cancelled');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <PageHeader title="Leave" subtitle="Ask for time off and track your requests." />
      <div className="grid-2">
        <ApplyForm onApplied={load} />
        <div className="card">
          <h3>Summary</h3>
          <div className="mini-stats">
            {['PENDING', 'APPROVED', 'REJECTED'].map((s) => (
              <div key={s} className="mini-stat">
                <div className="mini-value">{requests ? requests.filter((r) => r.status === s).length : '—'}</div>
                <Badge value={s} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card table-card" style={{ marginTop: 18 }}>
        <h3 style={{ padding: '4px 4px 12px' }}>My requests</h3>
        {!requests ? (
          <Spinner />
        ) : requests.length === 0 ? (
          <EmptyState title="No leave requests yet" text="Requests you submit will show up here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th className="right"></th></tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{label(r.leaveType)}</td>
                    <td>{fmtDate(r.startDate)}</td>
                    <td>{fmtDate(r.endDate)}</td>
                    <td className="muted">{r.reason || '—'}</td>
                    <td><Badge value={r.status} /></td>
                    <td className="right">
                      {r.status === 'PENDING' && (
                        <button className="btn btn-outline btn-sm" onClick={() => cancel(r.id)}>Cancel</button>
                      )}
                    </td>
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

// ================= ADMIN VIEW =================
function DecisionModal({ request, onClose, onDone }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function decide(status) {
    setBusy(true);
    setError('');
    try {
      await api(`/leaves/${request.id}/decision`, { method: 'PUT', body: { status, comment: comment || null } });
      onDone(status === 'APPROVED' ? 'Leave approved' : 'Leave rejected');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Review leave request"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-danger" onClick={() => decide('REJECTED')} disabled={busy}>Reject</button>
          <button className="btn btn-primary" onClick={() => decide('APPROVED')} disabled={busy}>Approve</button>
        </>
      }
    >
      <div className="person" style={{ marginBottom: 14 }}>
        <Avatar first={request.employee.firstName} last={request.employee.lastName} />
        <div>
          <strong>{request.employee.firstName} {request.employee.lastName}</strong>
          <div className="muted small">{request.employee.employeeId}</div>
        </div>
      </div>
      <p>
        <strong>{label(request.leaveType)}</strong> · {fmtDate(request.startDate)} to {fmtDate(request.endDate)}
      </p>
      <p className="muted">{request.reason || 'No reason given.'}</p>
      <label>
        Note to employee (optional)
        <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={300} />
      </label>
      <ErrorBox message={error} />
    </Modal>
  );
}

function AdminLeave() {
  const toast = useToast();
  const [tab, setTab] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (tab) params.set('status', tab);
    try {
      const res = await api(`/leaves?${params}`);
      setRows(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    load();
  }, [load]);

  const tabs = ['PENDING', 'APPROVED', 'REJECTED'];

  return (
    <>
      <PageHeader title="Leave requests" subtitle="Review and respond to time-off requests from your team." />

      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => { setTab(t); setPage(1); }}>
            {label(t)}
          </button>
        ))}
      </div>

      <div className="card table-card">
        {loading ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState title={`No ${label(tab)} requests`} text="Nothing to review here right now." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Type</th><th>Dates</th><th>Reason</th><th>Status</th><th className="right"></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="person">
                        <Avatar first={r.employee.firstName} last={r.employee.lastName} size={32} />
                        <div>
                          <strong>{r.employee.firstName} {r.employee.lastName}</strong>
                          <div className="muted small">{r.employee.employeeId}</div>
                        </div>
                      </div>
                    </td>
                    <td>{label(r.leaveType)}</td>
                    <td>{fmtDate(r.startDate)} → {fmtDate(r.endDate)}</td>
                    <td className="muted">{r.reason || '—'}</td>
                    <td><Badge value={r.status} /></td>
                    <td className="right">
                      {r.status === 'PENDING' && (
                        <button className="btn btn-primary btn-sm" onClick={() => setReviewing(r)}>Review</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onChange={setPage} />
      </div>

      {reviewing && (
        <DecisionModal
          request={reviewing}
          onClose={() => setReviewing(null)}
          onDone={(msg) => { toast(msg); setReviewing(null); load(); }}
        />
      )}
    </>
  );
}

export default function LeavePage() {
  const { user } = useAuth();
  return ADMIN.includes(user.role) ? <AdminLeave /> : <EmployeeLeave />;
}
