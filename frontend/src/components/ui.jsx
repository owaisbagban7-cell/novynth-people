// components/ui.jsx
// Reusable building blocks: pop-up windows, status badges, toast messages,
// avatars, pagination and empty states. Every page uses these for a consistent look.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Icon } from './Icons.jsx';
import { label } from '../utils/format.js';

// ---------- Toast messages (small pop-ups in the corner) ----------
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3800);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span className="toast-icon">
              <Icon name={t.type === 'success' ? 'check' : 'x'} size={16} />
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Usage: const toast = useToast(); toast('Saved!'); toast('Something failed', 'error');
export function useToast() {
  return useContext(ToastContext);
}

// ---------- Pop-up window ----------
export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// A yes/no question before something is deleted
export function ConfirmModal({ title, message, confirmLabel = 'Confirm', busy, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="muted">{message}</p>
    </Modal>
  );
}

// ---------- Coloured status label ----------
export function Badge({ value }) {
  if (!value) return null;
  const cls = String(value).toLowerCase().replace(/_/g, '-');
  return <span className={`badge badge-${cls}`}>{label(value)}</span>;
}

// ---------- Round initials avatar ----------
const AVATAR_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#14b8a6'];

export function Avatar({ first = '', last = '', size = 36 }) {
  const name = `${first}${last}`;
  const colour = AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  const initials = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || '?';
  return (
    <span className="avatar" style={{ background: colour, width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

// ---------- Page title row ----------
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

// ---------- Shown when a list has nothing in it ----------
export function EmptyState({ title, text }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name="inbox" size={26} />
      </div>
      <h3>{title}</h3>
      {text && <p className="muted">{text}</p>}
    </div>
  );
}

// ---------- Previous / Next buttons ----------
export function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;
  return (
    <div className="pagination">
      <span className="muted">
        {total} total · page {page} of {totalPages}
      </span>
      <div className="row">
        <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
    </div>
  );
}

export function ErrorBox({ message }) {
  return message ? <div className="alert alert-error">{message}</div> : null;
}
