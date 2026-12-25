import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

export const parseDate = (s) => (s ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) || s.includes('T') ? s : `${s.replace(' ', 'T')}Z`) : null);
export const fmtDate = (s) => (s ? parseDate(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtDay = (s) => (s ? parseDate(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const label = (s) => (s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
/** Spreadsheet-safe CSV cell: quoted, and text that a spreadsheet would run as a formula is neutralised. */
export const csvCell = (v) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
export const toCsv = (head, rows) => [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
/** Downloads rows as a CSV file that Excel opens with ₹ and Hindi intact (UTF-8 with BOM). */
export const downloadCsv = (filename, head, rows) => {
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(head, rows)], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const today = () => new Date().toISOString().slice(0, 10);
export const csvName = (what) => `pestkill-${what}-${today()}.csv`;
export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

export const STATUS_TONE = {
  new: 'info', contacted: 'warning', scheduled: 'info', in_progress: 'warning', completed: 'success', cancelled: 'danger',
  pending: 'warning', resolved: 'success', closed: 'neutral',
  shortlisted: 'info', interview: 'warning', hired: 'success', rejected: 'danger',
  unpaid: 'warning', paid: 'success', void: 'neutral',
  confirmed: 'info', processing: 'warning', shipped: 'info', delivered: 'success', approved: 'success', active: 'success', hidden: 'neutral',
};
export const LEAD_STATUSES = ['new', 'contacted', 'scheduled', 'in_progress', 'completed', 'cancelled'];

export const Badge = ({ value }) => <span className={`badge badge-${STATUS_TONE[value] || 'neutral'}`}>{label(value)}</span>;

export const useLoad = (path) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!path) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try { setData(await api(path)); } catch (e) { setError(e.message); }
    setLoading(false);
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, setData, error, loading, reload };
};

/**
 * Ref callback for a container of console tables: copies each column heading onto its cells
 * (data-label), so the phone layout can show rows as labelled cards.
 */
export const useCellLabels = () => {
  const observer = useRef(null);
  return useCallback((root) => {
    observer.current?.disconnect();
    if (!root) return;
    const run = () => root.querySelectorAll('table.adm-table').forEach((t) => {
      const heads = [...(t.tHead?.rows[0]?.cells || [])].map((c) => c.dataset.short || c.textContent.trim());
      for (const row of t.tBodies[0]?.rows || []) {
        let col = 0;
        for (const cell of row.cells) {
          const text = cell.colSpan > 1 ? '' : heads[col] || '';
          if (cell.dataset.label !== text) cell.dataset.label = text;
          col += cell.colSpan;
        }
      }
    });
    run();
    observer.current = new MutationObserver(run);
    observer.current.observe(root, { childList: true, subtree: true });
  }, []);
};

export const State = ({ loading, error, empty, children }) => {
  if (loading) return <div className="adm-state"><span className="spinner" /> Loading…</div>;
  if (error) return <div className="adm-state error">{error}</div>;
  if (empty) return <div className="adm-state">{empty}</div>;
  return children;
};
