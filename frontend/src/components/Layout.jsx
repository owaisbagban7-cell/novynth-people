// components/Layout.jsx
// The frame every logged-in page sits inside: sidebar, top bar, breadcrumbs, account menu and the page itself.
// On small screens the sidebar becomes a drawer opened from the menu button.

import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api } from '../api/client.js';
import { Icon } from './Icons.jsx';
import { Avatar, Modal } from './ui.jsx';

const ADMIN = ['SUPER_ADMIN', 'HR_ADMIN'];
const COLLAPSED_KEY = 'novynth_sidebar_collapsed';

// Menu grouped into sections. `roles` limits an item to the listed roles.
const sections = [
  {
    title: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', end: true }],
  },
  {
    title: 'People',
    items: [
      { to: '/employees', label: 'Employees', icon: 'users', roles: ADMIN },
      { to: '/departments', label: 'Departments', icon: 'building' },
      { to: '/attendance', label: 'Attendance', icon: 'calendar' },
      { to: '/leaves', label: 'Leave', icon: 'plane' },
      { to: '/calendar', label: 'Calendar', icon: 'calendar' },
      { to: '/documents', label: 'Documents', icon: 'upload' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { to: '/announcements', label: 'Announcements', icon: 'inbox' },
      { to: '/reports', label: 'Reports', icon: 'spark', roles: ADMIN },
      { to: '/notifications', label: 'Notifications', icon: 'bell' },
      { to: '/audit', label: 'Audit Log', icon: 'log', roles: ['SUPER_ADMIN'] },
    ],
  },
];

// Used for breadcrumbs: the path segment -> the page name
const PAGE_NAMES = {
  '': 'Dashboard',
  employees: 'Employees',
  departments: 'Departments',
  attendance: 'Attendance',
  leaves: 'Leave',
  notifications: 'Notifications',
  announcements: 'Announcements',
  calendar: 'Calendar',
  documents: 'Documents',
  reports: 'Reports',
  audit: 'Audit Log',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [unread, setUnread] = useState(0);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const accountRef = useRef(null);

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

  // Remember the sidebar choice
  useEffect(() => {
    localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
  }, [collapsed]);

  // Close the drawer and account menu when the page changes
  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  // Close the account menu when clicking outside it, or pressing Escape
  useEffect(() => {
    if (!menuOpen) return undefined;
    function onDown(e) {
      if (accountRef.current && !accountRef.current.contains(e.target)) setMenuOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  // Breadcrumb: Home / Page name
  const firstSegment = location.pathname.split('/').filter(Boolean)[0] || '';
  const pageName = PAGE_NAMES[firstSegment] || 'Page';

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const roleLabel = user.role.replace('_', ' ').toLowerCase();

  const shellClass = ['app-shell', collapsed && 'collapsed', drawerOpen && 'drawer-open'].filter(Boolean).join(' ');

  return (
    <div className={shellClass}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <span className="brand-logo">N</span>
          <div>
            <div className="brand-name">NOVYNTH</div>
            <div className="brand-sub">PEOPLE</div>
          </div>
        </div>

        {sections.map((section) => {
          const visible = section.items.filter((l) => !l.roles || l.roles.includes(user.role));
          if (visible.length === 0) return null;
          return (
            <div key={section.title}>
              <div className="nav-label">{section.title}</div>
              <nav className="nav">
                {visible.map((l) => (
                  <NavLink key={l.to} to={l.to} end={l.end} className="nav-link" data-tip={l.label} title={collapsed ? l.label : undefined}>
                    <Icon name={l.icon} />
                    <span>{l.label}</span>
                    {l.to === '/notifications' && unread > 0 && <span className="nav-count">{unread}</span>}
                  </NavLink>
                ))}
              </nav>
            </div>
          );
        })}

        <div className="sidebar-foot">
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <Avatar first={user.firstName} last={user.lastName} size={38} />
            <div style={{ minWidth: 0 }}>
              <div className="ellipsis"><strong>{user.firstName} {user.lastName}</strong></div>
              <div className="muted small">{roleLabel}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="scrim" onClick={() => setDrawerOpen(false)} />

      <div className="main">
        <header className="topbar">
          <div className="row" style={{ flexWrap: 'nowrap', gap: 10, minWidth: 0 }}>
            <button
              className="icon-btn menu-btn"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Open menu"
            >
              <Icon name="menu" />
            </button>
            <button
              className="icon-btn desktop-only"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <Icon name="panelLeft" />
            </button>
            <div className="topbar-left">
              <div className="crumbs">
                <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
                {firstSegment && (
                  <>
                    <span className="sep">/</span>
                    <span>{pageName}</span>
                  </>
                )}
              </div>
              <div className="topbar-title">{greeting()}, {user.firstName} 👋</div>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className="icon-btn"
              onClick={() => setHelpOpen(true)}
              title="Help and support"
              aria-label="Help and support"
            >
              <Icon name="help" />
            </button>
            <button
              className="icon-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label="Switch theme"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button
              className="icon-btn notif-btn"
              onClick={() => navigate('/notifications')}
              title="Notifications"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            >
              <Icon name="bell" />
              {unread > 0 && <span className="dot-count">{unread > 9 ? '9+' : unread}</span>}
            </button>

            <div className="account" ref={accountRef}>
              <button
                className="account-trigger"
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar first={user.firstName} last={user.lastName} size={30} />
                <span className="small" style={{ fontWeight: 600, color: 'var(--text)' }}>{user.firstName}</span>
                <span className="muted small" aria-hidden="true">▾</span>
              </button>

              {menuOpen && (
                <div className="account-menu" role="menu">
                  <div className="who">
                    <div style={{ fontWeight: 600, color: 'var(--text)' }}>{user.firstName} {user.lastName}</div>
                    <div className="muted small">{user.email}</div>
                    <div className="small" style={{ marginTop: 4, color: 'var(--primary)', fontWeight: 600 }}>{roleLabel}</div>
                  </div>
                  <button role="menuitem" onClick={() => { setMenuOpen(false); setHelpOpen(true); }}>
                    <Icon name="help" size={16} /> Help and support
                  </button>
                  <button role="menuitem" onClick={() => { setMenuOpen(false); toggleTheme(); }}>
                    <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
                    {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                  </button>
                  <button role="menuitem" onClick={() => { setMenuOpen(false); setCollapsed((v) => !v); }} className="desktop-only">
                    <Icon name="panelLeft" size={16} /> {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  </button>
                  <button role="menuitem" onClick={handleLogout} style={{ color: 'var(--danger)' }}>
                    <Icon name="logout" size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content">
          <div className="muted small" style={{ marginBottom: 18 }}>{today}</div>
          <Outlet />
        </main>
      </div>

      {helpOpen && (
        <Modal
          title="Help and support"
          onClose={() => setHelpOpen(false)}
          footer={<button className="btn btn-primary" onClick={() => setHelpOpen(false)}>Got it</button>}
        >
          <div className="form" style={{ gap: 12 }}>
            <p>Need a hand? Here is where to look first:</p>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
              <li><strong>Attendance:</strong> check in and out from the Dashboard. Late arrivals are marked after 09:30 IST.</li>
              <li><strong>Leave:</strong> apply from the Leave page. Your HR team sees it straight away.</li>
              <li><strong>Notifications:</strong> the bell shows updates about your requests.</li>
              <li><strong>Account:</strong> to change your details or password, contact your HR admin.</li>
            </ul>
          </div>
        </Modal>
      )}
    </div>
  );
}
