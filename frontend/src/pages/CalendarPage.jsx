// pages/CalendarPage.jsx
// Month view of public holidays and leave.
// Admins: see everyone's leave, filter by department, add and remove holidays.
// Employees: see holidays and their own leave.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from '../components/Icons.jsx';
import { ConfirmModal, ErrorBox, Modal, PageHeader, Spinner, useToast } from '../components/ui.jsx';
import { label } from '../utils/format.js';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_CHIPS = 2;

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

// The grid always starts on a Monday and ends on a Sunday, so it has full weeks
function buildGrid(monthStart) {
  const first = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const gridStart = addDays(first, -offset);
  const lastOfMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const endOffset = (7 - ((lastOfMonth.getDay() + 6) % 7) - 1);
  const gridEnd = addDays(lastOfMonth, endOffset);
  const days = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(new Date(d));
  return { days, gridStart, gridEnd };
}

const leaveChipClass = (status) => (status === 'APPROVED' ? 'cal-leave approved' : 'cal-leave pending');

export default function CalendarPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdminUser = ADMIN.includes(user.role);

  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(() => keyOf(new Date()));
  const [data, setData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [deptId, setDeptId] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(null); // null = closed, otherwise { date, name }
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const { days, gridStart, gridEnd } = useMemo(() => buildGrid(month), [month]);

  const load = useCallback(() => {
    const params = new URLSearchParams({ from: keyOf(gridStart), to: keyOf(gridEnd) });
    if (isAdminUser && deptId) params.set('departmentId', deptId);
    api(`/calendar?${params}`)
      .then((res) => { setData(res.data); setError(''); })
      .catch((err) => setError(err.message));
  }, [gridStart, gridEnd, deptId, isAdminUser]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  useEffect(() => {
    if (isAdminUser) api('/departments').then((res) => setDepartments(res.data)).catch(() => {});
  }, [isAdminUser]);

  // Everything that falls on one day
  function itemsOn(key) {
    const holidays = (data?.holidays || []).filter((h) => h.date === key);
    const leaves = (data?.leaves || []).filter((l) => l.startDate <= key && key <= l.endDate);
    return { holidays, leaves };
  }

  const todayKey = keyOf(new Date());
  const monthLabel = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const selectedItems = itemsOn(selected);
  const monthHolidays = (data?.holidays || []).filter((h) => h.date.slice(0, 7) === keyOf(month).slice(0, 7));

  function shiftMonth(n) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  }

  function goToday() {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(keyOf(now));
  }

  async function saveHoliday(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/holidays', { method: 'POST', body: { date: adding.date, name: adding.name } });
      toast(res.message);
      setAdding(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeHoliday() {
    setBusy(true);
    try {
      const res = await api(`/holidays/${removing.id}`, { method: 'DELETE' });
      toast(res.message);
      setRemoving(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle={isAdminUser ? 'Holidays and leave across the company.' : 'Public holidays and your leave.'}
        actions={
          isAdminUser && (
            <button className="btn btn-primary" onClick={() => setAdding({ date: selected, name: '' })}>
              <Icon name="plus" size={16} /> Add holiday
            </button>
          )
        }
      />

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
            <h2 style={{ fontSize: 17, minWidth: 180, textAlign: 'center' }}>{monthLabel}</h2>
            <button className="btn btn-outline btn-sm" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
            <button className="btn btn-glass btn-sm" onClick={goToday}>Today</button>
          </div>
          <div className="row" style={{ gap: 14 }}>
            <span className="small"><span className="cal-dot holiday" /> Holiday</span>
            <span className="small"><span className="cal-dot approved" /> Approved leave</span>
            <span className="small"><span className="cal-dot pending" /> Pending</span>
            {isAdminUser && (
              <select value={deptId} onChange={(e) => setDeptId(e.target.value)} style={{ width: 200 }} aria-label="Filter by department">
                <option value="">All departments</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            )}
          </div>
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {!data && !error && <Spinner />}

      {data && (
        <div className="card cal-card">
          <div className="cal-week">
            {WEEKDAYS.map((w) => <div key={w} className="cal-weekday">{w}</div>)}
          </div>
          <div className="cal-grid">
            {days.map((d) => {
              const key = keyOf(d);
              const { holidays, leaves } = itemsOn(key);
              const inMonth = d.getMonth() === month.getMonth();
              const isSelected = key === selected;
              const extra = leaves.length + holidays.length - MAX_CHIPS;
              return (
                <button
                  key={key}
                  className={`cal-day ${inMonth ? '' : 'other'} ${key === todayKey ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelected(key)}
                  aria-label={`${key}${holidays.length ? ', holiday' : ''}${leaves.length ? `, ${leaves.length} leave` : ''}`}
                >
                  <span className="cal-num">{d.getDate()}</span>
                  <span className="cal-chips">
                    {holidays.slice(0, MAX_CHIPS).map((h) => (
                      <span key={h.id} className="cal-chip holiday" title={h.name}>{h.name}</span>
                    ))}
                    {leaves.slice(0, Math.max(0, MAX_CHIPS - holidays.length)).map((l) => (
                      <span key={l.id} className={`cal-chip ${leaveChipClass(l.status)}`} title={`${l.employeeName} · ${label(l.leaveType)}`}>
                        {l.employeeName}
                      </span>
                    ))}
                    {extra > 0 && <span className="cal-more">+{extra} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {data && (
        <div className="chart-grid" style={{ marginTop: 14 }}>
          <div className="card">
            <div className="chart-head">
              <h3>{parseKey(selected).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
              {isAdminUser && (
                <button className="btn btn-outline btn-sm" onClick={() => setAdding({ date: selected, name: '' })}>
                  <Icon name="plus" size={14} /> Add holiday
                </button>
              )}
            </div>
            {selectedItems.holidays.length === 0 && selectedItems.leaves.length === 0 && (
              <div className="muted small">Nothing scheduled for this day.</div>
            )}
            <div className="form" style={{ gap: 10 }}>
              {selectedItems.holidays.map((h) => (
                <div key={h.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <span><span className="cal-dot holiday" /> <strong>{h.name}</strong></span>
                  <span className="badge badge-absent">Holiday</span>
                </div>
              ))}
              {selectedItems.leaves.map((l) => (
                <div key={l.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <span className="ellipsis">
                    <strong>{l.employeeName}</strong>
                    <span className="muted small"> · {label(l.leaveType)}{l.departmentName ? ` · ${l.departmentName}` : ''}</span>
                  </span>
                  <span className={`badge ${l.status === 'APPROVED' ? 'badge-approved' : 'badge-pending'}`}>{label(l.status)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="chart-head">
              <h3>Holidays this month</h3>
              <span className="muted small">{monthHolidays.length}</span>
            </div>
            {monthHolidays.length === 0 && <div className="muted small">No holidays set for this month.</div>}
            <div className="form" style={{ gap: 10 }}>
              {monthHolidays.map((h) => (
                <div key={h.id} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <span>
                    <strong>{h.name}</strong>
                    <span className="muted small"> · {parseKey(h.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  </span>
                  {isAdminUser && (
                    <button className="btn btn-danger btn-sm" onClick={() => setRemoving(h)}>Remove</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {adding && (
        <Modal
          title="Add a holiday"
          onClose={() => setAdding(null)}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => setAdding(null)}>Cancel</button>
              <button form="holiday-form" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save holiday'}</button>
            </>
          }
        >
          <form id="holiday-form" className="form" onSubmit={saveHoliday}>
            <label>
              Date
              <input type="date" value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value })} required />
            </label>
            <label>
              Holiday name
              <input value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} placeholder="e.g. Republic Day" required maxLength={100} />
            </label>
          </form>
        </Modal>
      )}

      {removing && (
        <ConfirmModal
          title="Remove holiday?"
          message={`"${removing.name}" will be removed from the calendar.`}
          confirmLabel="Remove"
          busy={busy}
          onConfirm={removeHoliday}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
