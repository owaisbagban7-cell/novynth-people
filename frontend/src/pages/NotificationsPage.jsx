// pages/NotificationsPage.jsx
// Your messages: leave decisions, new requests, welcome notes. Unread ones are highlighted.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useToast, PageHeader, EmptyState, Spinner, Pagination } from '../components/ui.jsx';
import { fmtDateTime } from '../utils/format.js';

const ICONS = { LEAVE: '🌴', INFO: '💬' };

export default function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ page, limit: 15 });
    if (filter === 'unread') params.set('unread', 'true');
    try {
      const res = await api(`/notifications?${params}`);
      setItems(res.data);
      setUnreadCount(res.unreadCount);
      setPagination(res.pagination);
    } catch (err) {
      toast(err.message, 'error');
    }
  }, [page, filter]);

  useEffect(() => {
    load();
  }, [load]);

  // Tell the sidebar bell to update its count
  const notifyChanged = () => window.dispatchEvent(new Event('notifications-changed'));

  async function markRead(id) {
    try {
      await api(`/notifications/${id}/read`, { method: 'PUT' });
      notifyChanged();
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function markAll() {
    try {
      const res = await api('/notifications/read-all', { method: 'PUT' });
      toast(res.message);
      notifyChanged();
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `You have ${unreadCount} unread message${unreadCount === 1 ? '' : 's'}.` : 'You are all caught up.'}
        actions={
          unreadCount > 0 && (
            <button className="btn btn-outline" onClick={markAll}>Mark all as read</button>
          )
        }
      />

      <div className="tabs">
        <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => { setFilter('all'); setPage(1); }}>All</button>
        <button className={`tab ${filter === 'unread' ? 'active' : ''}`} onClick={() => { setFilter('unread'); setPage(1); }}>Unread</button>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing here" text={filter === 'unread' ? 'No unread messages.' : 'New messages will appear here.'} />
      ) : (
        <div className="notif-list">
          {items.map((n) => (
            <div key={n.id} className={`card notif ${n.isRead ? '' : 'unread'}`}>
              <div className="notif-icon">{ICONS[n.type] || '🔔'}</div>
              <div className="notif-body">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{n.title}</strong>
                  <span className="muted small">{fmtDateTime(n.createdAt)}</span>
                </div>
                <p className="muted" style={{ margin: '6px 0 0' }}>{n.message}</p>
              </div>
              {!n.isRead && (
                <button className="btn btn-outline btn-sm" onClick={() => markRead(n.id)}>Mark read</button>
              )}
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <Pagination pagination={pagination} onChange={setPage} />
      </div>
    </>
  );
}
