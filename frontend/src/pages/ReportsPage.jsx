// pages/ReportsPage.jsx
// Company reports for admins: attendance, leave and the employee directory.
// Each report can be shown on screen, exported as a CSV file, or printed.

import { useEffect, useState } from 'react';
import { api, downloadFile } from '../api/client.js';
import { Icon } from '../components/Icons.jsx';
import { EmptyState, ErrorBox, PageHeader, Spinner, useToast } from '../components/ui.jsx';

const REPORTS = [
  { id: 'attendance', title: 'Attendance', icon: 'calendar', text: 'Present, late, absent and attendance rate for each person.', usesDates: true },
  { id: 'leave', title: 'Leave', icon: 'plane', text: 'Every leave request in the period, with status and days.', usesDates: true },
  { id: 'employees', title: 'Employee directory', icon: 'users', text: 'Everyone on the current team, with department and status.', usesDates: false },
];

const firstOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('en-CA');
};
const today = () => new Date().toLocaleDateString('en-CA');

export default function ReportsPage() {
  const toast = useToast();
  const [type, setType] = useState('attendance');
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const current = REPORTS.find((r) => r.id === type);

  useEffect(() => {
    api('/departments').then((res) => setDepartments(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ from, to });
    if (departmentId) params.set('departmentId', departmentId);
    setLoading(true);
    setError('');
    api(`/reports/${type}?${params}`)
      .then((res) => setReport(res.data))
      .catch((err) => { setError(err.message); setReport(null); })
      .finally(() => setLoading(false));
  }, [type, from, to, departmentId]);

  async function exportCsv() {
    const params = new URLSearchParams({ from, to, format: 'csv' });
    if (departmentId) params.set('departmentId', departmentId);
    try {
      await downloadFile(`/reports/${type}?${params}`, `novynth-${type}-${from}-to-${to}.csv`);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Reports"
          subtitle="Choose a report, set the period, then export it or print it."
          actions={
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-outline" onClick={() => window.print()} disabled={!report}>Print</button>
              <button className="btn btn-primary" onClick={exportCsv} disabled={!report}>
                <Icon name="download" size={16} /> Export CSV
              </button>
            </div>
          }
        />

        <div className="quick-grid" style={{ marginBottom: 18 }}>
          {REPORTS.map((r) => (
            <button
              key={r.id}
              className={`card quick-card ${type === r.id ? 'report-active' : ''}`}
              onClick={() => setType(r.id)}
              style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'var(--text)', borderColor: type === r.id ? 'var(--primary)' : undefined }}
              aria-pressed={type === r.id}
            >
              <span className="stat-icon"><Icon name={r.icon} /></span>
              <div>
                <strong>{r.title}</strong>
                <span>{r.text}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="card" style={{ marginBottom: 14 }}>
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
            <label>
              From
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} disabled={!current.usesDates} />
            </label>
            <label>
              To
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} disabled={!current.usesDates} />
            </label>
            <label>
              Department
              <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">All departments</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
          </div>
          {!current.usesDates && <div className="small muted" style={{ marginTop: 10 }}>The directory is a snapshot, so dates do not apply.</div>}
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {loading && !report && <Spinner />}

      {report && (
        <div className="report-sheet">
          <div className="report-head">
            <div>
              <h2>{report.title}</h2>
              <div className="small muted">
                {current.usesDates ? `${report.from} to ${report.to}` : 'Current directory'}
                {departmentId && departments.length ? ` · ${departments.find((d) => String(d.id) === String(departmentId))?.name || ''}` : ''}
                {' · Generated '}{new Date().toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="mini-stats">
            {report.summary.map((s) => (
              <div key={s.label} className="mini-stat">
                <div className="mini-label">{s.label}</div>
                <div className="mini-value">{s.value}</div>
              </div>
            ))}
          </div>

          {report.rows.length === 0 ? (
            <div className="card">
              <EmptyState title="No records for this period" text="Try a wider date range or another department." />
            </div>
          ) : (
            <div className="card table-card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {report.columns.map((c) => <th key={c.key}>{c.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, i) => (
                      <tr key={i}>
                        {report.columns.map((c) => <td key={c.key}>{row[c.key] === '' || row[c.key] === null || row[c.key] === undefined ? '—' : String(row[c.key])}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {report.note && <p className="small muted" style={{ marginTop: 12 }}>{report.note}</p>}
        </div>
      )}
    </>
  );
}
