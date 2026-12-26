// utils/format.js
// Small helpers that turn database values into friendly text.

const pad = (n) => String(n).padStart(2, '0');

// Date -> "2026-12-26" (for form inputs). Uses local date parts so India dates don't shift.
export function toDateInput(value) {
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Today in India time as "2026-12-26"
export function todayIso() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export const fmtDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtTime = (value) =>
  value ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

export const fmtDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';

// "ON_LEAVE" -> "on leave"
export const label = (value) => (value ? String(value).replace(/_/g, ' ').toLowerCase() : '—');
