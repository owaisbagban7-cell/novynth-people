// pages/AuditPage.jsx
// The security diary: who did what, and when. Only Super Admins can open this page.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useToast, Badge, PageHeader, EmptyState, Pagination, Spinner, Avatar } from '../components/ui.jsx';
import { fmtDateTime, label } from '../utils/format.js';

const ENTITIES = ['Employee', 'Department', 'Attendance', 'LeaveRequest', 'Notification', 'User', 'System'];

// Colour the action label by what happened
function actionTone(action) {
  if (/DELETE|REJECT/.test(action)) return 'terminated';
  if (/CREATE|APPROVE|APPLY|IMPORT|MARK/.test(action)) return 'active';
  if (/UPDATE|CANCEL|LOGOUT/.test(action)) return 'probation';
  return 'on-leave';
}

export default function AuditPage() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  const [debouncedAction, setDebouncedAction] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedAction(action); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [action]);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ page, limit: 20 });
    if (entity) params.set('entity', entity);
    if (debouncedAction) params.set('action', debouncedAction.toUpperCase());
    try {
      const res = await api(`/audit?${params}`);
      setRows(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast(err.message, 'error');
    }
  }, [page, entity, debouncedAction]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title="Audit log" subtitle="A record of every important change in the system. Nothing here can be edited." />

      <div className="toolbar">
        <select value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
          <option value="">All areas</option>
          {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <div className="search-box">
          <input placeholder="Filter by action, e.g. CREATE, DELETE, LOGIN" value={action} onChange={(e) => setAction(e.target.value)} />
        </div>
      </div>

      <div className="card table-card">
        {!rows ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState title="No entries match" text="Try a different area or action filter." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>When</th><th>Who</th><th>Action</th><th>Area</th><th>Details</th><th>IP</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="muted nowrap">{fmtDateTime(r.createdAt)}</td>
                    <td>
                      {r.user ? (
                        <div className="person">
                          <Avatar first={r.user.firstName} last={r.user.lastName} size={28} />
                          <div>
                            <div>{r.user.firstName} {r.user.lastName}</div>
                            <div className="muted small">{label(r.user.role)}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="muted">System</span>
                      )}
                    </td>
                    <td><span className={`badge badge-${actionTone(r.action)}`}>{r.action}</span></td>
                    <td>{r.entity}</td>
                    <td className="muted">{r.description || '—'}</td>
                    <td className="mono small">{r.ipAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onChange={setPage} />
      </div>
    </>
  );
}
