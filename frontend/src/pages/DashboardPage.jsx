// pages/DashboardPage.jsx
// The home screen. Admins see live charts built from the database.
// Employees see a welcome message and a check-in button.

import { useEffect, useState } from 'react';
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

// Chart.js needs these pieces registered before it can draw
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#a855f7'];
const chartText = { color: '#94a3b8' };

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: chartText } },
  scales: {
    x: { ticks: chartText, grid: { color: 'rgba(148,163,184,0.12)' } },
    y: { ticks: chartText, grid: { color: 'rgba(148,163,184,0.12)' }, beginAtZero: true },
  },
};

function StatCard({ label, value, icon }) {
  return (
    <div className="card stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <div className="muted">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/analytics/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="muted">Loading dashboard…</div>;

  const today = data.todayAttendance;
  const trendLabels = data.attendanceTrend.map((d) =>
    new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  );

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p className="muted">A live picture of your people, updated from the database.</p>

      <div className="stat-grid">
        <StatCard icon="👥" label="Total employees" value={data.totals.employees} />
        <StatCard icon="✅" label="Active" value={data.totals.activeEmployees} />
        <StatCard icon="🏢" label="Departments" value={data.totals.departments} />
        <StatCard icon="⏳" label="Pending leave" value={data.totals.pendingLeaves} />
        <StatCard icon="🟢" label="Present today" value={today.PRESENT + today.LATE} />
        <StatCard icon="❔" label="Not marked today" value={today.notMarked} />
      </div>

      <div className="chart-grid">
        <div className="card chart-card">
          <h3>Headcount by department</h3>
          <div className="chart-box">
            <Bar
              options={baseOptions}
              data={{
                labels: data.departmentHeadcount.map((d) => d.name),
                datasets: [{ label: 'Employees', data: data.departmentHeadcount.map((d) => d.count), backgroundColor: COLORS[0], borderRadius: 6 }],
              }}
            />
          </div>
        </div>

        <div className="card chart-card">
          <h3>Employment status</h3>
          <div className="chart-box">
            <Doughnut
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: chartText } } }}
              data={{
                labels: data.employmentStatus.map((s) => s.status.replace('_', ' ')),
                datasets: [{ data: data.employmentStatus.map((s) => s.count), backgroundColor: COLORS, borderWidth: 0 }],
              }}
            />
          </div>
        </div>

        <div className="card chart-card chart-wide">
          <h3>Attendance, last 7 days</h3>
          <div className="chart-box">
            <Line
              options={baseOptions}
              data={{
                labels: trendLabels,
                datasets: [
                  { label: 'Present', data: data.attendanceTrend.map((d) => d.PRESENT), borderColor: COLORS[3], backgroundColor: COLORS[3], tension: 0.35 },
                  { label: 'Late', data: data.attendanceTrend.map((d) => d.LATE), borderColor: COLORS[2], backgroundColor: COLORS[2], tension: 0.35 },
                  { label: 'Absent', data: data.attendanceTrend.map((d) => d.ABSENT), borderColor: COLORS[4], backgroundColor: COLORS[4], tension: 0.35 },
                ],
              }}
            />
          </div>
        </div>

        <div className="card chart-card">
          <h3>Leave by type</h3>
          <div className="chart-box">
            <Doughnut
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: chartText } } }}
              data={{
                labels: data.leavesByType.map((l) => l.type),
                datasets: [{ data: data.leavesByType.map((l) => l.count), backgroundColor: COLORS, borderWidth: 0 }],
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function EmployeeDashboard({ user }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function checkIn() {
    setMessage('');
    setError('');
    try {
      const res = await api('/attendance/check-in', { method: 'POST' });
      setMessage(`${res.message} — status: ${res.data.status}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function checkOut() {
    setMessage('');
    setError('');
    try {
      const res = await api('/attendance/check-out', { method: 'POST' });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="dashboard">
      <h1>Hello, {user.firstName} 👋</h1>
      <p className="muted">Here's your day at a glance.</p>

      <div className="card" style={{ maxWidth: 560 }}>
        <h3>Today's attendance</h3>
        <div className="row">
          <button className="btn btn-primary" onClick={checkIn}>Check in</button>
          <button className="btn btn-outline" onClick={checkOut}>Check out</button>
        </div>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'HR_ADMIN';
  return isAdmin ? <AdminDashboard /> : <EmployeeDashboard user={user} />;
}
