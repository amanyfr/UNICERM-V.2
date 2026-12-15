import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, beranda } from '../auth.jsx';
import { api } from '../api.js';
import { inisial } from '../format.js';
import Icon, { Aster, Sparkle } from './Icon.jsx';
import { Loading } from './ui.jsx';

export function Blobs() {
  return (
    <>
      <div className="blobs" aria-hidden="true">
        <i className="b1" /><i className="b2" /><i className="b3" />
        <Sparkle size={22} style={{ left: '52%', top: 96 }} />
        <Sparkle size={14} style={{ right: '20%', top: 120, opacity: .85 }} />
        <Sparkle size={18} style={{ right: '7%', top: 236, opacity: .9 }} />
      </div>
      <div className="blob-bottom" aria-hidden="true" />
    </>
  );
}

function useBelumDibaca() {
  const loc = useLocation();
  const [n, setN] = useState(0);
  useEffect(() => { api.get('/notifikasi', { belum: 1, limit: 1 }).then((r) => setN(r.belumDibaca)).catch(() => {}); }, [loc.pathname]);
  return n;
}

export function RequireRole({ kind, role, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (user === undefined) return <Loading />;
  if (!user) return <Navigate to={`/masuk?ke=${encodeURIComponent(loc.pathname)}`} replace />;
  if (user.kind !== kind || (role && user.role !== role)) return <Navigate to={beranda(user)} replace />;
  return children;
}

const C_NAV = [
  ['/beranda', 'Beranda', 'home'], ['/chat', 'Uni Bot', 'bot'], ['/poin', 'Poin', 'star'],
  ['/klaim', 'Klaim', 'bag'], ['/tiket', 'Tiket', 'ticket'], ['/penawaran', 'Penawaran', 'tag'],
];
const C_BOTTOM = [['/beranda', 'Beranda', 'home'], ['/chat', 'Uni Bot', 'bot'], ['/poin', 'Poin', 'star'], ['/tiket', 'Tiket', 'ticket'], ['/profil', 'Profil', 'user']];

export function CustomerShell({ kicker, title, actions, children, bare }) {
  const { user } = useAuth();
  const n = useBelumDibaca();
  return (
    <div className="cream-bg">
      <Blobs />
      <div className="c-shell">
        <header className="c-top">
          <Link to="/beranda" className="c-brand"><Aster /><span className="wordmark">UNICeRM</span></Link>
          <nav className="c-nav top" aria-label="Menu customer">
            {C_NAV.map(([to, label, ic]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}><Icon name={ic} size={16} />{label}</NavLink>)}
          </nav>
          <div className="c-actions">
            <Link to="/notifikasi" className="icon-btn" aria-label={`Notifikasi${n ? `, ${n} belum dibaca` : ''}`}><Icon name="bell" />{n > 0 && <span className="dot" />}</Link>
            <Link to="/profil" className="avatar" aria-label="Profil saya">{inisial(user?.nama)}</Link>
          </div>
        </header>
        {!bare && (kicker || title) && (
          <div className="c-head">
            <div>{kicker && <p className="kicker">{kicker}</p>}<h1 className="h1">{title}</h1></div>
            {actions && <div className="row wrap">{actions}</div>}
          </div>
        )}
        <main id="isi">{children}</main>
      </div>
      <nav className="c-bottom" aria-label="Menu customer">
        {C_BOTTOM.map(([to, label, ic]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}><Icon name={ic} size={19} />{label}</NavLink>)}
      </nav>
    </div>
  );
}

// Menu staf dikelompokkan agar semua halaman terlihat di sidebar.
const ADMIN_MENU = [
  ['Utama', [['/admin', 'Ringkasan', 'grid'], ['/admin/tiket', 'Tiket', 'ticket'], ['/admin/customer', 'Customer', 'users'], ['/admin/lead', 'Calon Customer', 'userplus']]],
  ['Pemasaran', [['/admin/campaign', 'Campaign', 'mega'], ['/admin/reaktivasi', 'Template Reaktivasi', 'refresh'], ['/admin/benefit', 'Benefit', 'gift'], ['/admin/verifikasi', 'Verifikasi Kode', 'check']]],
  ['Data', [['/admin/transaksi', 'Transaksi & Impor', 'upload'], ['/admin/pengetahuan', 'Basis Pengetahuan', 'book']]],
  ['Sistem', [['/admin/akun', 'Akun Internal', 'shield'], ['/admin/pengaturan', 'Pengaturan', 'gear'], ['/admin/log', 'Log Aktivitas', 'clock']]],
];
const CS_MENU = [
  ['Layanan', [['/cs', 'Antrean Tiket', 'ticket'], ['/cs/catat', 'Catat Tiket', 'plus'], ['/cs/dashboard', 'Dashboard Tiket', 'chart']]],
  ['Customer', [['/cs/customer', 'Customer', 'users'], ['/cs/verifikasi', 'Verifikasi Kode', 'check'], ['/cs/transaksi', 'Transaksi WA', 'bag']]],
];

export function StaffShell({ title, desc, actions, children }) {
  const { user, keluar } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const n = useBelumDibaca();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const f = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', f);
    return () => document.removeEventListener('keydown', f);
  }, [open]);
  const admin = user?.role === 'ADMIN';
  const menu = admin ? ADMIN_MENU : CS_MENU;
  const base = admin ? '/admin' : '/cs';
  const aktif = (to) => (to === base ? loc.pathname === to || (to === '/cs' && loc.pathname.startsWith('/cs/tiket')) : loc.pathname.startsWith(to));
  const keluarAkun = async () => { await keluar(); nav('/masuk'); };
  return (
    <div className="s-page s-layout">
      <aside className={`s-side${open ? ' open' : ''}`} aria-label="Menu staf">
        <Link to={base} className="s-logo"><Aster /><span className="wordmark">UNICeRM</span></Link>
        <nav className="s-menu">
          {menu.map(([grup, items]) => (
            <div key={grup} className="s-grup">
              <p className="s-grup-label">{grup}</p>
              {items.map(([to, label, ic]) => (
                <Link key={to} to={to} className={`s-item${aktif(to) ? ' active' : ''}`} aria-current={aktif(to) ? 'page' : undefined}><Icon name={ic} size={17} />{label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="s-akun">
          <span className="avatar y">{inisial(user?.nama)}</span>
          <div className="grow" style={{ minWidth: 0 }}><strong className="small">{user?.nama}</strong><div className="tiny">{admin ? 'Admin' : 'Customer Service'} · @{user?.username}</div></div>
          <button className="s-keluar" onClick={keluarAkun} aria-label="Keluar" title="Keluar"><Icon name="logout" size={17} /></button>
        </div>
      </aside>
      {open && <div className="s-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className="s-konten">
        <header className="s-hero">
          <div className="bg" aria-hidden="true"><img src="/auth-bg.jpg" alt="" /></div>
          <div className="s-bar">
            <div className="row s-bar-kiri" style={{ gap: 10 }}>
              <button className="ghost-btn s-burger" aria-label="Buka menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
              <Link to={base} className="s-logo s-logo-mob"><Aster /><span className="wordmark">UNICeRM</span></Link>
            </div>
            <Link to={`${base}/notifikasi`} className="ghost-btn" aria-label={`Notifikasi${n ? `, ${n} belum dibaca` : ''}`}><Icon name="bell" />{n > 0 && <span className="dot" />}</Link>
          </div>
          <div className="s-title">
            <div><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
            {actions && <div className="row wrap">{actions}</div>}
          </div>
        </header>
        <main className="s-main" id="isi">{children}</main>
      </div>
    </div>
  );
}
