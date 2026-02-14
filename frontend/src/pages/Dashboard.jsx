import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../hooks/useSocket';
import { bookmarks as bookmarksApi, MAX_BOOKMARKS } from '../api/client';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';
import './Dashboard.css';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, bookmarkCount, setBookmarkCount, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const socket = useSocket(true);

  const [bookmarks, setBookmarks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [duplicateWarn, setDuplicateWarn] = useState(false);

  const fetchList = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await bookmarksApi.list({ page, limit: 10, search, filter, sort });
      setBookmarks(res.bookmarks);
      setPagination(res.pagination);
    } catch (err) {
      setToast({ message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [search, filter, sort]);

  useEffect(() => {
    fetchList(pagination.page);
  }, [fetchList, pagination.page]);

  useEffect(() => {
    if (!socket) return;
    const refetch = () => fetchList(pagination.page);
    socket.on('bookmark:created', refetch);
    socket.on('bookmark:updated', refetch);
    socket.on('bookmark:deleted', refetch);
    socket.on('bookmark:bulk-deleted', refetch);
    return () => {
      socket.off('bookmark:created', refetch);
      socket.off('bookmark:updated', refetch);
      socket.off('bookmark:deleted', refetch);
      socket.off('bookmark:bulk-deleted', refetch);
    };
  }, [socket, fetchList, pagination.page]);

  const checkDuplicate = useCallback(async () => {
    const t = formTitle.trim();
    const u = formUrl.trim();
    if (!t || !u) { setDuplicateWarn(false); return; }
    try {
      const { duplicate } = await bookmarksApi.checkDuplicate(t, u);
      setDuplicateWarn(duplicate);
    } catch {
      setDuplicateWarn(false);
    }
  }, [formTitle, formUrl]);

  useEffect(() => {
    const t = setTimeout(checkDuplicate, 400);
    return () => clearTimeout(t);
  }, [formTitle, formUrl, checkDuplicate]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const title = formTitle.trim();
    const url = formUrl.trim();
    if (!title || !url) { setToast({ message: 'Title and URL required', type: 'error' }); return; }
    if (duplicateWarn) {
      setToast({ message: 'Bookmark already exists.', type: 'error' });
      return;
    }
    if (bookmarkCount >= MAX_BOOKMARKS) {
      setToast({ message: `Maximum ${MAX_BOOKMARKS} bookmarks allowed.`, type: 'error' });
      return;
    }
    setAdding(true);
    try {
      await bookmarksApi.create({ title, url });
      setFormTitle('');
      setFormUrl('');
      setDuplicateWarn(false);
      setBookmarkCount((c) => c + 1);
      setToast({ message: 'Bookmark added', type: 'success' });
      fetchList(1);
    } catch (err) {
      setToast({ message: err.message, type: 'error' });
    } finally {
      setAdding(false);
    }
  };

  const handlePin = async (id, pinned) => {
    try {
      await bookmarksApi.pin(id, pinned);
      setToast({ message: pinned ? 'Pinned' : 'Unpinned', type: 'success' });
      fetchList(pagination.page);
    } catch (err) {
      setToast({ message: err.message, type: 'error' });
    }
  };

  const handleCopy = (url) => {
    navigator.clipboard.writeText(url);
    setToast({ message: 'Link copied', type: 'success' });
  };

  const openInNewTab = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openEdit = (b) => {
    setEditId(b._id);
    setEditTitle(b.title);
    setEditUrl(b.url);
  };

  const handleEditSave = async () => {
    if (!editId) return;
    try {
      await bookmarksApi.update(editId, { title: editTitle.trim(), url: editUrl.trim() });
      setEditId(null);
      setToast({ message: 'Updated', type: 'success' });
      fetchList(pagination.page);
    } catch (err) {
      setToast({ message: err.message, type: 'error' });
    }
  };

  const handleDelete = (b) => {
    setConfirm({
      title: 'Delete bookmark?',
      message: `"${b.title}" will be removed. You will receive an email confirmation.`,
      onConfirm: async () => {
        try {
          await bookmarksApi.delete(b._id);
          setBookmarkCount((c) => Math.max(0, c - 1));
          setToast({ message: 'Deleted', type: 'success' });
          setConfirm(null);
          fetchList(pagination.page);
        } catch (err) {
          setToast({ message: err.message, type: 'error' });
        }
      },
    });
  };

  const handleBulkDelete = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setConfirm({
      title: 'Delete selected bookmarks?',
      message: `${ids.length} bookmark(s) will be removed. You will receive email(s) for each.`,
      onConfirm: async () => {
        try {
          await bookmarksApi.bulkDelete(ids);
          setBookmarkCount((c) => Math.max(0, c - ids.length));
          setSelectedIds(new Set());
          setToast({ message: 'Deleted', type: 'success' });
          setConfirm(null);
          fetchList(pagination.page);
        } catch (err) {
          setToast({ message: err.message, type: 'error' });
        }
      },
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === bookmarks.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(bookmarks.map((b) => b._id)));
  };

  const pinnedCount = bookmarks.filter((b) => b.pinned).length;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1 className="dashboard-logo">Smart Bookmark Saver</h1>
        </div>
        <div className="header-right">
          <div className="profile-info">
            <img src={user?.photo || ''} alt="" className="profile-photo" />
            <div className="profile-meta">
              <span className="profile-name">{user?.name}</span>
              <span className="profile-count">{bookmarkCount} / {MAX_BOOKMARKS} bookmarks</span>
            </div>
          </div>
          <button type="button" className="btn-icon" onClick={toggle} aria-label="Theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button type="button" className="btn-logout" onClick={() => { logout(); navigate('/'); }}>Logout</button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="add-section">
          <form onSubmit={handleAdd} className="add-form">
            <input type="text" placeholder="Title" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="add-input" />
            <input type="url" placeholder="https://..." value={formUrl} onChange={(e) => setFormUrl(e.target.value)} className="add-input" />
            <button type="submit" className="btn-add" disabled={adding || bookmarkCount >= MAX_BOOKMARKS}>
              {adding ? 'Adding…' : 'Add'}
            </button>
          </form>
          {duplicateWarn && <p className="duplicate-warn">Bookmark already exists. Same title and URL found.</p>}
          {bookmarkCount >= MAX_BOOKMARKS && <p className="limit-warn">Maximum {MAX_BOOKMARKS} bookmarks reached. Delete some to add more.</p>}
        </section>

        <section className="toolbar">
          <input type="search" placeholder="Search title or URL..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchList(1)} className="search-input" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="toolbar-select">
            <option value="all">All</option>
            <option value="pinned">Pinned</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="toolbar-select">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">Title A–Z</option>
          </select>
          <button type="button" className="btn-apply" onClick={() => fetchList(1)}>Apply</button>
          {selectedIds.size > 0 && <button type="button" className="btn-bulk-delete" onClick={handleBulkDelete}>Delete ({selectedIds.size})</button>}
        </section>

        <section className="list-section">
          {loading ? (
            <p className="list-loading">Loading…</p>
          ) : bookmarks.length === 0 ? (
            <p className="list-empty">No bookmarks yet. Add one above.</p>
          ) : (
            <>
              <div className="list-header">
                <label className="checkbox-wrap">
                  <input type="checkbox" checked={bookmarks.length > 0 && selectedIds.size === bookmarks.length} onChange={selectAll} />
                  <span>Select all</span>
                </label>
              </div>
              <ul className="bookmark-list">
                {bookmarks.map((b) => (
                  <li key={b._id} className={`bookmark-row ${b.pinned ? 'pinned' : ''}`}>
                    <label className="checkbox-wrap">
                      <input type="checkbox" checked={selectedIds.has(b._id)} onChange={() => toggleSelect(b._id)} />
                    </label>
                    <button type="button" className="pin-btn" onClick={() => handlePin(b._id, !b.pinned)} title={b.pinned ? 'Unpin' : 'Pin (max 3)'} disabled={!b.pinned && pinnedCount >= 3}>
                      {b.pinned ? '📌' : '📍'}
                    </button>
                    <div className="bookmark-content">
                      <a href={b.url} target="_blank" rel="noopener noreferrer" className="bookmark-title">{b.title}</a>
                      <a href={b.url} target="_blank" rel="noopener noreferrer" className="bookmark-url">{b.url}</a>
                      <span className="bookmark-date">Saved {formatDate(b.createdAt)}</span>
                    </div>
                    <div className="bookmark-actions">
                      <button type="button" className="action-btn" onClick={() => handleCopy(b.url)} title="Copy link">Copy</button>
                      <button type="button" className="action-btn" onClick={() => openInNewTab(b.url)} title="Open in new tab">Open</button>
                      <button type="button" className="action-btn" onClick={() => openEdit(b)}>Edit</button>
                      <button type="button" className="action-btn delete" onClick={() => handleDelete(b)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
              {pagination.totalPages > 1 && (
                <div className="pagination">
                  <button type="button" disabled={pagination.page <= 1} onClick={() => fetchList(pagination.page - 1)}>Previous</button>
                  <span>Page {pagination.page} of {pagination.totalPages}</span>
                  <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchList(pagination.page + 1)}>Next</button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {editId && (
        <div className="modal-overlay" onClick={() => setEditId(null)}>
          <div className="modal-box edit-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Edit bookmark</h3>
            <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Title" className="add-input" />
            <input type="url" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} placeholder="URL" className="add-input" />
            <div className="modal-actions">
              <button type="button" className="btn-cancel" onClick={() => setEditId(null)}>Cancel</button>
              <button type="button" className="btn-confirm" onClick={handleEditSave}>Save</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal open={!!confirm} title={confirm?.title} message={confirm?.message} confirmLabel="Delete" onConfirm={confirm?.onConfirm} onCancel={() => setConfirm(null)} />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
