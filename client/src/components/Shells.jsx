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
        <Sparkle size={24} style={{ left: '14%', top: 110 }} />
        <Sparkle size={14} style={{ right: '22%', top: 120, opacity: .85 }} />
        <Sparkle size={18} style={{ left: '64%', top: 210, opacity: .9 }} />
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

const ADMIN_TABS = [['/admin', 'Ringkasan', 'grid'], ['/admin/tiket', 'Tiket', 'ticket'], ['/admin/customer', 'Customer', 'users'], ['/admin/campaign', 'Campaign', 'mega'], ['/admin/benefit', 'Benefit', 'gift']];
const ADMIN_MORE = [['/admin/lead', 'Calon Customer'], ['/admin/transaksi', 'Transaksi & Impor'], ['/admin/pengetahuan', 'Basis Pengetahuan'], ['/admin/reaktivasi', 'Template Reaktivasi'], ['/admin/verifikasi', 'Verifikasi Kode'], ['/admin/akun', 'Akun Internal'], ['/admin/pengaturan', 'Pengaturan'], ['/admin/log', 'Log Aktivitas']];
const CS_TABS = [['/cs', 'Antrean Tiket', 'ticket'], ['/cs/catat', 'Catat Tiket', 'plus'], ['/cs/verifikasi', 'Verifikasi Kode', 'check'], ['/cs/customer', 'Customer', 'users'], ['/cs/transaksi', 'Transaksi WA', 'bag'], ['/cs/dashboard', 'Dashboard Tiket', 'chart']];

export function StaffShell({ title, desc, actions, children }) {
  const { user, keluar } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const n = useBelumDibaca();
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  const [akun, setAkun] = useState(false);
  const ref = useRef();
  useEffect(() => { setMore(false); setOpen(false); setAkun(false); }, [loc.pathname]);
  useEffect(() => {
    const f = (e) => { if (!ref.current?.contains(e.target)) { setMore(false); setAkun(false); } };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  const admin = user?.role === 'ADMIN';
  const tabs = admin ? ADMIN_TABS : CS_TABS;
  const aktif = (to) => (to === '/admin' || to === '/cs' ? loc.pathname === to || (to === '/cs' && loc.pathname.startsWith('/cs/tiket')) : loc.pathname.startsWith(to));
  const moreAktif = admin && ADMIN_MORE.find(([to]) => loc.pathname.startsWith(to));
  const base = admin ? '/admin' : '/cs';
  return (
    <div className="s-page">
      <header className="s-hero">
        <div className="bg" aria-hidden="true"><img src="/auth-bg.jpg" alt="" /></div>
        <div className="s-bar" ref={ref}>
          <Link to={base} className="row" style={{ textDecoration: 'none', color: '#fff', gap: 10 }}><Aster /><span className="wordmark" style={{ fontSize: 26 }}>UNICeRM</span></Link>
          <nav className={`s-nav${open ? ' open' : ''}`} aria-label="Menu staf">
            {tabs.map(([to, label, ic]) => <Link key={to} to={to} className={`pill${aktif(to) ? ' active' : ''}`} aria-current={aktif(to) ? 'page' : undefined}><Icon name={ic} size={15} />{label}</Link>)}
            {admin && (
              <div className="more">
                <button type="button" className={`pill${moreAktif ? ' active' : ''}`} aria-haspopup="true" aria-expanded={more} onClick={() => setMore((v) => !v)}>{moreAktif ? moreAktif[1] : 'Lainnya'}<Icon name="arrow" size={14} style={{ transform: 'rotate(90deg)' }} /></button>
                {more && <div className="more-menu" role="menu">{ADMIN_MORE.map(([to, label]) => <Link key={to} to={to} role="menuitem" className={loc.pathname.startsWith(to) ? 'active' : ''}>{label}</Link>)}</div>}
              </div>
            )}
          </nav>
          <div className="row" style={{ gap: 10 }}>
            <button className="ghost-btn s-burger" aria-label="Buka menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}><Icon name="menu" /></button>
            <Link to={`${base}/notifikasi`} className="ghost-btn" aria-label={`Notifikasi${n ? `, ${n} belum dibaca` : ''}`}><Icon name="bell" />{n > 0 && <span className="dot" />}</Link>
            <div className="more">
              <button className="avatar y" style={{ cursor: 'pointer' }} aria-label="Menu akun" aria-expanded={akun} onClick={() => setAkun((v) => !v)}>{inisial(user?.nama)}</button>
              {akun && <div className="more-menu" role="menu" style={{ color: 'var(--ink)' }}>
                <div style={{ padding: '8px 12px 10px' }}><strong>{user?.nama}</strong><div className="tiny muted">{admin ? 'Admin' : 'Customer Service'} · @{user?.username}</div></div>
                <a href="/" role="menuitem" onClick={async (e) => { e.preventDefault(); await keluar(); nav('/masuk'); }}><Icon name="logout" size={15} style={{ verticalAlign: -3, marginRight: 8 }} />Keluar</a>
              </div>}
            </div>
          </div>
        </div>
        <div className="s-title">
          <div><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
          {actions && <div className="row wrap">{actions}</div>}
        </div>
      </header>
      <main className="s-main" id="isi">{children}</main>
    </div>
  );
}
