import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, beranda } from '../auth.jsx';
import { api } from '../api.js';
import { inisial } from '../format.js';
import Icon, { Aster, Sparkle } from './Icon.jsx';
import { Loading } from './ui.jsx';
import { BannerKertas, LatarKabur } from './Kertas.jsx';

export function Blobs() {
  return (
    <>
      <div className="blobs" aria-hidden="true">
        <i className="b1" /><i className="b2" /><i className="b3" />
        <Sparkle size={22} style={{ left: '52%', top: 96 }} />
        <Sparkle size={14} style={{ right: '20%', top: 120, opacity: .85 }} />
        <Sparkle size={18} style={{ right: '7%', top: 236, opacity: .9 }} />
      </div>
      <LatarKabur redup />
      <div className="blob-bottom" aria-hidden="true" />
    </>
  );
}

// Menu profil di kanan atas untuk semua peran: identitas, Edit profil (customer), dan Keluar.
export function MenuProfil({ gelap }) {
  const { user, keluar } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [buka, setBuka] = useState(false);
  const ref = useRef();
  useEffect(() => setBuka(false), [loc.pathname]);
  useEffect(() => {
    const f = (e) => { if (!ref.current?.contains(e.target)) setBuka(false); };
    const k = (e) => { if (e.key === 'Escape') setBuka(false); };
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, []);
  const customer = user?.kind === 'customer';
  const peran = customer ? 'Customer' : user?.role === 'ADMIN' ? 'Admin' : 'Customer Service';
  return (
    <div className="profil-menu" ref={ref}>
      <button type="button" className={`avatar profil-btn${gelap ? ' y' : ''}`} aria-haspopup="menu" aria-expanded={buka} aria-label="Menu profil" onClick={() => setBuka((v) => !v)}>
        {inisial(user?.nama)}
      </button>
      {buka && (
        <div className="more-menu profil-pop" role="menu">
          <div className="profil-kepala">
            <span className="avatar y" aria-hidden="true">{inisial(user?.nama)}</span>
            <div style={{ minWidth: 0 }}><strong>{user?.nama}</strong><span>@{user?.username} · {peran}</span></div>
          </div>
          {customer && <Link to="/profil" role="menuitem"><Icon name="edit" size={16} />Edit profil</Link>}
          <a href="/masuk" role="menuitem" className="keluar" onClick={async (e) => { e.preventDefault(); await keluar(); nav('/masuk'); }}><Icon name="logout" size={16} />Keluar</a>
        </div>
      )}
    </div>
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
            <MenuProfil />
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

// Sidebar staf dua panel: rail ikon per bagian + panel daftar menu bagian yang dipilih.
const ADMIN_MENU = [
  { id: 'utama', label: 'Utama', icon: 'grid', items: [['/admin', 'Ringkasan', 'grid'], ['/admin/tiket', 'Tiket', 'ticket'], ['/admin/customer', 'Customer', 'users'], ['/admin/lead', 'Calon Customer', 'userplus']] },
  { id: 'pemasaran', label: 'Pemasaran', icon: 'mega', items: [['/admin/campaign', 'Campaign', 'mega'], ['/admin/reaktivasi', 'Template Reaktivasi', 'refresh'], ['/admin/benefit', 'Benefit', 'gift'], ['/admin/verifikasi', 'Verifikasi Kode', 'check']] },
  { id: 'data', label: 'Data', icon: 'book', items: [['/admin/transaksi', 'Transaksi & Impor', 'upload'], ['/admin/pengetahuan', 'Basis Pengetahuan', 'book']] },
  { id: 'sistem', label: 'Sistem', icon: 'shield', items: [['/admin/akun', 'Akun Internal', 'shield'], ['/admin/pengaturan', 'Pengaturan', 'gear'], ['/admin/log', 'Log Aktivitas', 'clock']] },
];
const CS_MENU = [
  { id: 'layanan', label: 'Layanan', icon: 'ticket', items: [['/cs', 'Antrean Tiket', 'ticket'], ['/cs/catat', 'Catat Tiket', 'plus'], ['/cs/dashboard', 'Dashboard Tiket', 'chart']] },
  { id: 'customer', label: 'Customer', icon: 'users', items: [['/cs/customer', 'Customer', 'users'], ['/cs/verifikasi', 'Verifikasi Kode', 'check'], ['/cs/transaksi', 'Transaksi WA', 'bag']] },
];
const bacaPanel = () => { try { return localStorage.getItem('unicerm.panel') !== 'tutup'; } catch { return true; } };

export function StaffShell({ title, desc, actions, children, polos }) {
  const { user } = useAuth();
  const loc = useLocation();
  const n = useBelumDibaca();
  const admin = user?.role === 'ADMIN';
  const menu = admin ? ADMIN_MENU : CS_MENU;
  const base = admin ? '/admin' : '/cs';
  const aktif = (to) => (to === base ? loc.pathname === to || (to === '/cs' && loc.pathname.startsWith('/cs/tiket')) : loc.pathname.startsWith(to));
  const grupAktif = menu.find((g) => g.items.some(([to]) => aktif(to)))?.id || menu[0].id;
  const [grup, setGrup] = useState(grupAktif);
  const [panel, setPanel] = useState(bacaPanel);
  const [laci, setLaci] = useState(false);
  useEffect(() => { setGrup(grupAktif); setLaci(false); }, [loc.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') setLaci(false); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  const aturPanel = (v) => { setPanel(v); try { localStorage.setItem('unicerm.panel', v ? 'buka' : 'tutup'); } catch { /* abaikan */ } };
  const pilihGrup = (id) => { setGrup(id); if (!panel) aturPanel(true); };
  const g = menu.find((x) => x.id === grup) || menu[0];
  const railBtn = (x) => (
    <button key={x.id} type="button" className={`sb-rail-btn${(panel ? grup === x.id : grupAktif === x.id) ? ' on' : ''}${grupAktif === x.id ? ' here' : ''}`} onClick={() => pilihGrup(x.id)} title={x.label} aria-label={x.label} aria-pressed={grup === x.id}>
      <Icon name={x.icon} size={19} />
    </button>
  );
  return (
    <div className={`s-page sb-layout${panel ? '' : ' sb-tutup'}${polos ? ' polos' : ''}`}>
      <LatarKabur redup />
      {!polos && <div className="sb-bg" aria-hidden="true"><BannerKertas depan="#F3EEE3" className="sb-banner" /></div>}
      <aside className={`sb${laci ? ' laci' : ''}`} aria-label="Menu staf">
        <div className="sb-rail">
          <Link to={base} className="sb-logo" aria-label="UNICeRM"><Aster size={22} /></Link>
          <div className="sb-rail-grup">{menu.filter((x) => !x.bawah).map(railBtn)}</div>
          <div className="sb-rail-grup" style={{ marginTop: 'auto' }}>
            {menu.filter((x) => x.bawah).map(railBtn)}
          </div>
        </div>
        {panel && (
          <div className="sb-panel">
            <div className="sb-head">
              <div><p className="sb-kicker">{admin ? 'Admin' : 'Customer Service'}</p><h2>{g.label}</h2></div>
              <button type="button" className="sb-ikon" onClick={() => aturPanel(false)} title="Tutup panel" aria-label="Tutup panel menu"><Icon name="panel" size={18} /></button>
            </div>
            <nav className="sb-list">
              {g.items.map(([to, label, ic]) => (
                <Link key={to} to={to} className={`sb-item${aktif(to) ? ' active' : ''}`} aria-current={aktif(to) ? 'page' : undefined}><Icon name={ic} size={17} />{label}</Link>
              ))}
            </nav>
          </div>
        )}
      </aside>
      {laci && <div className="s-scrim" onClick={() => setLaci(false)} aria-hidden="true" />}
      <div className="sb-konten">
        <header className="s-hero">
          <div className="s-bar sb-bar-mob">
            <div className="row" style={{ gap: 10 }}>
              <button className="ghost-btn" aria-label="Buka menu" aria-expanded={laci} onClick={() => { aturPanel(true); setLaci(true); }}><Icon name="menu" /></button>
              <Link to={base} className="row" style={{ textDecoration: 'none', color: polos ? 'var(--ink)' : '#fff', gap: 8 }}><Aster /><span className="wordmark" style={{ fontSize: 22 }}>UNICeRM</span></Link>
            </div>
            <div className="row" style={{ gap: 8 }}><Link to={`${base}/notifikasi`} className="ghost-btn" aria-label={`Notifikasi${n ? `, ${n} belum dibaca` : ''}`}><Icon name="bell" />{n > 0 && <span className="dot" />}</Link><MenuProfil gelap={!polos} /></div>
          </div>
          <div className="s-atas"><Link to={`${base}/notifikasi`} className="ghost-btn" aria-label={`Notifikasi${n ? `, ${n} belum dibaca` : ''}`}><Icon name="bell" />{n > 0 && <span className="dot" />}</Link><MenuProfil gelap={!polos} /></div>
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
