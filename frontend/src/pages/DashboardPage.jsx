// pages/DashboardPage.jsx
// The home screen. Admins see a live overview with charts built from the database.
// Employees see their own day: check-in, check-out and quick links.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from '../components/Icons.jsx';
import { useToast, ErrorBox, Spinner } from '../components/ui.jsx';
import { label } from '../utils/format.js';
import { LatestAnnouncements } from './AnnouncementsPage.jsx';

// Chart.js needs these pieces registered before it can draw
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);

const PALETTE = ['#7c5cff', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#60a5fa'];
const TEXT = '#94a3b8';
const GRID = 'rgba(148, 163, 184, 0.10)';

// Shared chart look: soft grid, friendly tooltips, no clutter
const tooltip = {
  backgroundColor: 'rgba(15, 20, 38, 0.95)',
  borderColor: 'rgba(148, 163, 184, 0.2)',
  borderWidth: 1,
  titleColor: '#eef2ff',
  bodyColor: '#cbd5e1',
  padding: 12,
  cornerRadius: 12,
  displayColors: true,
  boxPadding: 4,
};

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip },
  scales: {
    x: { ticks: { color: TEXT }, grid: { display: false }, border: { display: false } },
    y: { ticks: { color: TEXT, precision: 0 }, grid: { color: GRID }, border: { display: false }, beginAtZero: true },
  },
};

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom', labels: { color: TEXT, usePointStyle: true, boxWidth: 8, padding: 18 } }, tooltip },
  scales: {
    x: { ticks: { color: TEXT }, grid: { display: false }, border: { display: false } },
    y: { ticks: { color: TEXT, precision: 0 }, grid: { color: GRID }, border: { display: false }, beginAtZero: true },
  },
  elements: { line: { borderWidth: 2.5 }, point: { radius: 3, hoverRadius: 6 } },
};

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: { position: 'bottom', labels: { color: TEXT, usePointStyle: true, boxWidth: 8, padding: 14 } },
    tooltip,
  },
};

// A number card with a coloured icon and a short note
function StatCard({ tone, icon, label: title, value, sub }) {
  return (
    <div className={`card stat-card ${tone}`}>
      <div className="stat-icon">
        <Icon name={icon} size={22} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="stat-label">{title}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

function Hero({ eyebrow, title, text, actions }) {
  return (
    <section className="hero">
      <div className="hero-text">
        <div className="hero-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {actions && <div className="hero-actions">{actions}</div>}
    </section>
  );
}

function AdminDashboard({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/analytics/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Spinner />;

  const today = data.todayAttendance;
  const presentToday = today.PRESENT + today.LATE + today.HALF_DAY;
  const attendanceRate = data.totals.employees
    ? Math.round((presentToday / data.totals.employees) * 100)
    : 0;

  const trendLabels = data.attendanceTrend.map((d) =>
    new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  );

  return (
    <>
      <Hero
        eyebrow="Company overview"
        title={`Welcome, ${user.firstName}`}
        text={`${presentToday} of ${data.totals.employees} people are in today (${attendanceRate}%). ${data.totals.pendingLeaves} leave request${data.totals.pendingLeaves === 1 ? '' : 's'} waiting for review.`}
        actions={
          <>
            <Link to="/employees" className="btn btn-white" style={{ textDecoration: 'none' }}>
              <Icon name="plus" size={16} /> Add employee
            </Link>
            <Link to="/leaves" className="btn btn-glass" style={{ textDecoration: 'none' }}>
              <Icon name="plane" size={16} /> Review leave
            </Link>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard tone="tone-indigo" icon="users" label="Total employees" value={data.totals.employees} sub={`${data.totals.activeEmployees} active`} />
        <StatCard tone="tone-cyan" icon="building" label="Departments" value={data.totals.departments} sub="Across the company" />
        <StatCard tone="tone-emerald" icon="check" label="Present today" value={presentToday} sub={`${attendanceRate}% attendance`} />
        <StatCard tone="tone-amber" icon="clock" label="Not marked yet" value={today.notMarked} sub="Awaiting check-in" />
        <StatCard tone="tone-rose" icon="plane" label="Pending leave" value={data.totals.pendingLeaves} sub="Needs your decision" />
      </div>

      <div className="chart-grid">
        <div className="card chart-card">
          <div className="chart-head">
            <h3>Headcount by department</h3>
            <span className="badge">Live</span>
          </div>
          <div className="chart-box">
            <Bar
              options={barOptions}
              data={{
                labels: data.departmentHeadcount.map((d) => d.name),
                datasets: [{
                  label: 'Employees',
                  data: data.departmentHeadcount.map((d) => d.count),
                  backgroundColor: (ctx) => {
                    const { chart } = ctx;
                    const { ctx: c, chartArea } = chart;
                    if (!chartArea) return PALETTE[0];
                    const g = c.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                    g.addColorStop(0, 'rgba(124, 92, 255, 0.35)');
                    g.addColorStop(1, 'rgba(124, 92, 255, 1)');
                    return g;
                  },
                  borderRadius: 10,
                  borderSkipped: false,
                  maxBarThickness: 46,
                }],
              }}
            />
          </div>
        </div>

        <div className="card chart-card">
          <div className="chart-head">
            <h3>Employment status</h3>
          </div>
          <div className="chart-box">
            <Doughnut
              options={doughnutOptions}
              data={{
                labels: data.employmentStatus.map((s) => label(s.status)),
                datasets: [{
                  data: data.employmentStatus.map((s) => s.count),
                  backgroundColor: PALETTE,
                  borderColor: 'rgba(5, 8, 20, 0.9)',
                  borderWidth: 3,
                  hoverOffset: 6,
                }],
              }}
            />
          </div>
        </div>

        <div className="card chart-card chart-wide">
          <div className="chart-head">
            <h3>Attendance, last 7 days</h3>
            <span className="muted small">Present, late and absent</span>
          </div>
          <div className="chart-box">
            <Line
              options={lineOptions}
              data={{
                labels: trendLabels,
                datasets: [
                  {
                    label: 'Present',
                    data: data.attendanceTrend.map((d) => d.PRESENT),
                    borderColor: '#34d399',
                    backgroundColor: 'rgba(52, 211, 153, 0.15)',
                    fill: true,
                    tension: 0.4,
                  },
                  {
                    label: 'Late',
                    data: data.attendanceTrend.map((d) => d.LATE),
                    borderColor: '#fbbf24',
                    backgroundColor: 'rgba(251, 191, 36, 0.10)',
                    tension: 0.4,
                  },
                  {
                    label: 'Absent',
                    data: data.attendanceTrend.map((d) => d.ABSENT),
                    borderColor: '#fb7185',
                    backgroundColor: 'rgba(251, 113, 133, 0.10)',
                    tension: 0.4,
                  },
                ],
              }}
            />
          </div>
        </div>

        <div className="card chart-card">
          <div className="chart-head">
            <h3>Leave by type</h3>
          </div>
          <div className="chart-box">
            <Doughnut
              options={doughnutOptions}
              data={{
                labels: data.leavesByType.map((l) => label(l.type)),
                datasets: [{
                  data: data.leavesByType.map((l) => l.count),
                  backgroundColor: PALETTE,
                  borderColor: 'rgba(5, 8, 20, 0.9)',
                  borderWidth: 3,
                  hoverOffset: 6,
                }],
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

function EmployeeDashboard({ user }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState(null);
  const [loaded, setLoaded] = useState(false);

  function refresh() {
    api('/attendance/today')
      .then((res) => setToday(res.data))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function act(path) {
    setBusy(true);
    try {
      const res = await api(path, { method: 'POST' });
      toast(res.message);
      refresh();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <Hero
        eyebrow={hello}
        title={`Hi ${user.firstName}, ready for the day?`}
        text={today?.checkIn
          ? `You checked in at ${new Date(today.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}. Have a productive day.`
          : 'Check in when you start work. Your team is counting on you.'}
      />

      <div className="card checkin-panel" style={{ marginBottom: 22 }}>
        <div>
          <h3 style={{ marginBottom: 4 }}>Today's attendance</h3>
          <div className="muted small">
            {!loaded ? 'Loading…' : today ? `Status: ${label(today.status)}` : 'Not checked in yet'}
          </div>
        </div>
        <div className="row">
          <button
            className="btn btn-primary"
            disabled={busy || !loaded || !!today?.checkIn}
            onClick={() => act('/attendance/check-in')}
          >
            <Icon name="check" size={16} /> Check in
          </button>
          <button
            className="btn btn-outline"
            disabled={busy || !loaded || !today?.checkIn || !!today?.checkOut}
            onClick={() => act('/attendance/check-out')}
          >
            Check out
          </button>
        </div>
      </div>

      <div className="section-title">Quick actions</div>
      <div className="quick-grid">
        <Link to="/leaves" className="card quick-card" style={{ textDecoration: 'none' }}>
          <span className="stat-icon tone-cyan"><Icon name="plane" /></span>
          <div><strong>Apply for leave</strong><span>Request time off</span></div>
        </Link>
        <Link to="/attendance" className="card quick-card" style={{ textDecoration: 'none' }}>
          <span className="stat-icon tone-indigo"><Icon name="calendar" /></span>
          <div><strong>My attendance</strong><span>View your history</span></div>
        </Link>
        <Link to="/notifications" className="card quick-card" style={{ textDecoration: 'none' }}>
          <span className="stat-icon tone-rose"><Icon name="bell" /></span>
          <div><strong>Notifications</strong><span>See the latest updates</span></div>
        </Link>
      </div>
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'HR_ADMIN';
  return (
    <>
      {isAdmin ? <AdminDashboard user={user} /> : <EmployeeDashboard user={user} />}
      <LatestAnnouncements />
    </>
  );
}
