// components/Layout.jsx
// The frame every logged-in page sits inside: sidebar, top bar with notifications, and the page.

import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api } from '../api/client.js';
import { Icon } from './Icons.jsx';
import { Avatar } from './ui.jsx';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];

const links = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/employees', label: 'Employees', icon: 'users', roles: ADMIN },
  { to: '/departments', label: 'Departments', icon: 'building' },
  { to: '/attendance', label: 'Attendance', icon: 'calendar' },
  { to: '/leaves', label: 'Leave', icon: 'plane' },
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/audit', label: 'Audit Log', icon: 'log', roles: ['SUPER_ADMIN'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  // Ask the server how many notifications are unread, now and every 30 seconds
  const refreshUnread = useCallback(() => {
    api('/notifications/unread-count')
      .then((res) => setUnread(res.data.unreadCount))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshUnread();
    const timer = setInterval(refreshUnread, 30000);
    window.addEventListener('notifications-changed', refreshUnread);
    return () => {
      clearInterval(timer);
      window.removeEventListener('notifications-changed', refreshUnread);
    };
  }, [refreshUnread]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo">N</span>
          <div>
            <div className="brand-name">NOVYNTH</div>
            <div className="brand-sub">PEOPLE</div>
          </div>
        </div>

        <div className="nav-label">Menu</div>
        <nav className="nav">
          {links
            .filter((l) => !l.roles || l.roles.includes(user.role))
            .map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className="nav-link">
                <Icon name={l.icon} />
                <span>{l.label}</span>
                {l.to === '/notifications' && unread > 0 && <span className="nav-count">{unread}</span>}
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-foot">
          <div className="muted small">Signed in as</div>
          <div className="row" style={{ marginTop: 6 }}>
            <Avatar first={user.firstName} last={user.lastName} size={34} />
            <div style={{ minWidth: 0 }}>
              <div className="ellipsis"><strong>{user.firstName} {user.lastName}</strong></div>
              <div className="muted small">{user.role.replace('_', ' ').toLowerCase()}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="muted small">Welcome back, {user.firstName}</div>
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggleTheme} title="Switch between dark and light theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <NavLink to="/notifications" className="icon-btn notif-btn" title="Notifications">
              <Icon name="bell" />
              {unread > 0 && <span className="dot-count">{unread > 9 ? '9+' : unread}</span>}
            </NavLink>
            <button className="btn btn-outline" onClick={handleLogout}>
              <Icon name="logout" size={16} /> Log out
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
