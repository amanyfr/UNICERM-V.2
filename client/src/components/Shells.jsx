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

// Semua menu staf tampil sebagai bubble; strip bisa digeser bila tidak muat.
const ADMIN_TABS = [['/admin', 'Ringkasan', 'grid'], ['/admin/tiket', 'Tiket', 'ticket'], ['/admin/customer', 'Customer', 'users'], ['/admin/lead', 'Calon Customer', 'userplus'],
  ['/admin/campaign', 'Campaign', 'mega'], ['/admin/reaktivasi', 'Template Reaktivasi', 'refresh'], ['/admin/benefit', 'Benefit', 'gift'], ['/admin/verifikasi', 'Verifikasi Kode', 'check'],
  ['/admin/transaksi', 'Transaksi & Impor', 'upload'], ['/admin/pengetahuan', 'Basis Pengetahuan', 'book'], ['/admin/akun', 'Akun Internal', 'shield'], ['/admin/pengaturan', 'Pengaturan', 'gear'], ['/admin/log', 'Log Aktivitas', 'clock']];
const CS_TABS = [['/cs', 'Antrean Tiket', 'ticket'], ['/cs/catat', 'Catat Tiket', 'plus'], ['/cs/verifikasi', 'Verifikasi Kode', 'check'], ['/cs/customer', 'Customer', 'users'], ['/cs/transaksi', 'Transaksi WA', 'bag'], ['/cs/dashboard', 'Dashboard Tiket', 'chart']];

function NavStrip({ tabs, aktif }) {
  const ref = useRef();
  const [ujung, setUjung] = useState({ kiri: false, kanan: false });
  const cek = () => {
    const el = ref.current;
    if (el) setUjung({ kiri: el.scrollLeft > 4, kanan: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    const el = ref.current;
    el?.querySelector('.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    cek();
    // Roda mouse vertikal menggeser strip ke samping selama masih bisa digeser.
    const roda = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const maks = el.scrollWidth - el.clientWidth;
      if (maks <= 0 || (e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= maks)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el?.addEventListener('wheel', roda, { passive: false });
    window.addEventListener('resize', cek);
    return () => { window.removeEventListener('resize', cek); el?.removeEventListener('wheel', roda); };
  }, []);
  const geser = (arah) => ref.current?.scrollBy({ left: arah * ref.current.clientWidth * 0.6, behavior: 'smooth' });
  return (
    <div className={`s-strip${ujung.kiri ? ' fade-l' : ''}${ujung.kanan ? ' fade-r' : ''}`}>
      {ujung.kiri && <button type="button" className="s-geser kiri" aria-label="Geser menu ke kiri" onClick={() => geser(-1)}><Icon name="back" size={16} /></button>}
      <nav ref={ref} className="s-nav" aria-label="Menu staf" onScroll={cek}>
        {tabs.map(([to, label, ic]) => <Link key={to} to={to} className={`pill${aktif(to) ? ' active' : ''}`} aria-current={aktif(to) ? 'page' : undefined}><Icon name={ic} size={15} />{label}</Link>)}
      </nav>
      {ujung.kanan && <button type="button" className="s-geser kanan" aria-label="Geser menu ke kanan" onClick={() => geser(1)}><Icon name="arrow" size={16} /></button>}
    </div>
  );
}

export function StaffShell({ title, desc, actions, children }) {
  const { user, keluar } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const n = useBelumDibaca();
  const [akun, setAkun] = useState(false);
  const ref = useRef();
  useEffect(() => { setAkun(false); }, [loc.pathname]);
  useEffect(() => {
    const f = (e) => { if (!ref.current?.contains(e.target)) setAkun(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  const admin = user?.role === 'ADMIN';
  const tabs = admin ? ADMIN_TABS : CS_TABS;
  const base = admin ? '/admin' : '/cs';
  const aktif = (to) => (to === base ? loc.pathname === to || (to === '/cs' && loc.pathname.startsWith('/cs/tiket')) : loc.pathname.startsWith(to));
  return (
    <div className="s-page">
      <header className="s-hero">
        <div className="bg" aria-hidden="true"><img src="/auth-bg.jpg" alt="" /></div>
        <div className="s-bar">
          <Link to={base} className="row s-brand" style={{ textDecoration: 'none', color: '#fff', gap: 10 }}><Aster /><span className="wordmark" style={{ fontSize: 26 }}>UNICeRM</span></Link>
          <NavStrip tabs={tabs} aktif={aktif} />
          <div className="row s-kanan" style={{ gap: 10 }} ref={ref}>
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
