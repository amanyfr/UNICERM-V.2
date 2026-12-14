import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { L } from '../format.js';
import Icon from './Icon.jsx';
import { api } from '../api.js';

// ---------- Toast ----------
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((msg, kind = 'ok') => {
    const id = Math.random();
    setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}</div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ---------- Data loader ----------
export function useApi(path, query, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const key = path + JSON.stringify(query || {});
  const muat = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true }));
    try { setState({ data: await api.get(path, query), error: null, loading: false }); }
    catch (e) { setState({ data: null, error: e.message, loading: false }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ...deps]);
  useEffect(() => { muat(); }, [muat]);
  return { ...state, muat, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
}

export function Loading({ label = 'Memuat…' }) {
  return <div className="center" role="status"><div className="spinner" /><span className="sr-only">{label}</span></div>;
}
export function ErrorBox({ error, onRetry }) {
  return <div className="card"><div className="alert bad">{error}</div>{onRetry && <button className="btn btn-light btn-sm" style={{ marginTop: 12 }} onClick={onRetry}>Coba lagi</button>}</div>;
}
export function Empty({ title, children, icon = 'sparkle' }) {
  return <div className="empty"><div style={{ color: 'var(--amber)', marginBottom: 8 }}><Icon name={icon} size={28} /></div><p className="h3">{title}</p>{children && <div className="small">{children}</div>}</div>;
}

// ---------- Modal ----------
export function Modal({ title, onClose, children, wide, footer }) {
  const ref = useRef();
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.querySelector('input,select,textarea,button')?.focus();
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="row between" style={{ marginBottom: 16 }}><h2 className="h2">{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup" style={{ width: 36, height: 36, background: 'transparent', border: 0 }}><Icon name="x" /></button></div>
        {children}
        {footer && <div className="row" style={{ justifyContent: 'flex-end', marginTop: 20 }}>{footer}</div>}
      </div>
    </div>
  );
}
export function Confirm({ title, children, onYes, onClose, yes = 'Ya, lanjutkan', danger }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Batal</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-dark'}`} disabled={busy} onClick={async () => { setBusy(true); try { await onYes(); onClose(); } finally { setBusy(false); } }}>{yes}</button>
    </>}>
      <div className="muted">{children}</div>
    </Modal>
  );
}

// ---------- Form ----------
export function Field({ label, hint, children, error }) {
  return <label className="field"><span>{label}{hint && <span className="hint"> · {hint}</span>}</span>{children}{error && <span className="err">{error}</span>}</label>;
}
export function Tabs({ value, onChange, items, label = 'Tab' }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((it) => (
        <button key={it.value} role="tab" className="tab" aria-selected={value === it.value} onClick={() => onChange(it.value)}>
          {it.label}{it.n !== undefined && <span className="n">{it.n}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Badge domain ----------
export const TierBadge = ({ tier }) => <span className={`badge ${tier?.toLowerCase()}`}>{L.tier[tier]}</span>;
export function StatusTiket({ status }) {
  const k = { BARU: 'info', DIPROSES: 'warn', SELESAI: 'ok' }[status];
  return <span className={`badge ${k}`}>{L.tiket[status]}</span>;
}
export function Prioritas({ p }) {
  const k = { TINGGI: 'bad', SEDANG: 'warn', RENDAH: '' }[p];
  return <span className={`badge ${k}`}>{L.prioritas[p]}</span>;
}
export function SegmenBadge({ s }) {
  const k = { LOYAL: 'gold', BARU: 'info', REGULER: '', BERISIKO: 'warn', TIDAK_AKTIF: 'bad', PROSPEK: '' }[s];
  return <span className={`badge ${k}`}>{L.segmen[s]}</span>;
}
export function Stat({ label, value, sub, accent }) {
  return <div className="card tight stat"><span className="l">{label}</span><span className="v" style={accent ? { color: accent } : undefined}>{value}</span>{sub && <span className="tiny muted">{sub}</span>}</div>;
}
export function Salin({ teks }) {
  const toast = useToast();
  return <button className="btn btn-light btn-sm" onClick={() => navigator.clipboard?.writeText(teks).then(() => toast('Disalin'))}><Icon name="copy" size={15} />Salin</button>;
}
