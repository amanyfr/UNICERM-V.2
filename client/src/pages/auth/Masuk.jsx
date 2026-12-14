import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, guestToken } from '../../api.js';
import { useAuth, beranda } from '../../auth.jsx';
import { Field } from '../../components/ui.jsx';
import { Blobs } from '../../components/Shells.jsx';
import Icon, { Aster } from '../../components/Icon.jsx';
import Orb from '../../components/Orb.jsx';

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
);

function TombolGoogle({ label, kodeReferral, onDone, onError }) {
  const [cfg, setCfg] = useState(null);
  const ref = useRef();
  useEffect(() => { api.get('/auth/config').then(setCfg).catch(() => setCfg({})); }, []);
  useEffect(() => {
    if (!cfg?.googleClientId) return;
    const init = () => {
      window.google.accounts.id.initialize({
        client_id: cfg.googleClientId,
        callback: async ({ credential }) => {
          try { onDone(await api.post('/auth/google', { credential, kodeReferral, guestToken: guestToken() })); } catch (e) { onError(e.message); }
        },
      });
      window.google.accounts.id.renderButton(ref.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 360, locale: 'id' });
    };
    if (window.google?.accounts) return init();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = init;
    document.head.appendChild(s);
  }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  if (cfg?.googleClientId) return <div ref={ref} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />;
  return (
    <button type="button" className="btn btn-light btn-block" style={{ minHeight: 46 }} onClick={() => onError('Login Google belum dikonfigurasi. Admin perlu mengisi GOOGLE_CLIENT_ID di server.')}>
      <GoogleG />{label}
    </button>
  );
}

export default function Masuk({ mode }) {
  const daftar = mode === 'daftar';
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { setUser, muat } = useAuth();
  const [f, setF] = useState({ identitas: '', password: '', nama: '', username: '', email: '', kodeReferral: sp.get('ref') || '', setuju: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [lihat, setLihat] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  useEffect(() => setErr(''), [mode]);

  const selesai = async (r) => {
    setUser(r.user); await muat();
    if (r.user.kind === 'customer' && (r.baru || daftar)) return nav('/lengkapi-profil');
    const ke = sp.get('ke');
    nav(ke && ke.startsWith('/') ? ke : beranda(r.user));
  };
  const kirim = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = daftar
        ? await api.post('/auth/daftar', { nama: f.nama, username: f.username, email: f.email, password: f.password, kodeReferral: f.kodeReferral || undefined, setuju: f.setuju, guestToken: guestToken() })
        : await api.post('/auth/masuk', { identitas: f.identitas, password: f.password, guestToken: guestToken() });
      await selesai(r);
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <aside className="auth-panel" aria-hidden="true">
        <div className="auth-mesh"><i className="m1" /><i className="m2" /><i className="m3" /><i className="m4" /></div>
        <div className="auth-grain" />
        <div className="row" style={{ gap: 10, position: 'relative' }}><Aster /><span className="wordmark" style={{ fontSize: 28 }}>UNICeRM</span></div>

        <div className="auth-preview">
          <div className="auth-orb"><Orb size={120} glow /></div>
          <div className="glass-card kartu-poin">
            <span className="tiny" style={{ opacity: .7 }}>Saldo poin</span>
            <strong>972</strong>
            <div className="row" style={{ gap: 6 }}><span className="mini-badge">Silver</span><span className="tiny" style={{ opacity: .75 }}>408 poin lagi ke Gold</span></div>
            <div className="mini-progress"><i /></div>
          </div>
          <div className="glass-card kartu-chat">
            <div className="row" style={{ gap: 8 }}><Orb size={22} /><span className="tiny" style={{ opacity: .75 }}>Uni Bot · baru saja</span></div>
            <p>Hai! Paket photobooth mulai Rp2,5 juta, sudah termasuk cetak unlimited.</p>
          </div>
        </div>

        <div style={{ position: 'relative', maxWidth: 460 }}>
          <h2 className="auth-judul">Satu akun untuk Uni‑Smiles dan Uni Gift Studio.</h2>
          <ul className="auth-fitur">
            <li><Icon name="bot" size={16} />Uni Bot menjawab 24 jam</li>
            <li><Icon name="star" size={16} />Poin dari setiap transaksi</li>
            <li><Icon name="gift" size={16} />Tukar poin dengan benefit</li>
          </ul>
        </div>
      </aside>
      <section className="auth-form">
        <Blobs />
        <div className="auth-box">
          <Link to="/" className="row auth-logo-form" style={{ textDecoration: 'none', gap: 8, marginBottom: 28, color: 'var(--ink)' }}><Aster size={20} /><span className="wordmark" style={{ fontSize: 24 }}>UNICeRM</span></Link>
          <p className="kicker">{daftar ? 'Buat akun customer' : 'Selamat datang kembali'}</p>
          <h1 className="h1" style={{ marginBottom: 6 }}>{daftar ? 'Daftar' : 'Masuk'}</h1>
          <p className="muted" style={{ margin: '0 0 22px' }}>{daftar ? 'Dapatkan 50 poin selamat datang saat akun dibuat.' : 'Pakai email, username, atau akun Google.'}</p>
          <form className="col" style={{ gap: 14 }} onSubmit={kirim} noValidate>
            {daftar ? <>
              <Field label="Nama lengkap"><input className="input" value={f.nama} onChange={set('nama')} autoComplete="name" required /></Field>
              <Field label="Username" hint="3–30 karakter, huruf kecil/angka/titik/garis bawah"><input className="input" value={f.username} onChange={(e) => setF((s) => ({ ...s, username: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '') }))} autoComplete="username" maxLength={30} required /></Field>
              <Field label="Email"><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></Field>
            </> : (
              <Field label="Email atau username"><input className="input" value={f.identitas} onChange={set('identitas')} autoComplete="username" required autoFocus /></Field>
            )}
            <Field label="Password" hint={daftar ? 'minimal 8 karakter' : undefined}>
              <div style={{ position: 'relative' }}>
                <input className="input" type={lihat ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete={daftar ? 'new-password' : 'current-password'} required minLength={daftar ? 8 : undefined} style={{ paddingRight: 70 }} />
                <button type="button" className="btn btn-ghost btn-sm" style={{ position: 'absolute', right: 6, top: 6 }} onClick={() => setLihat((v) => !v)}>{lihat ? 'Sembunyi' : 'Lihat'}</button>
              </div>
            </Field>
            {daftar && <>
              <Field label="Kode referral" hint="opsional"><input className="input" value={f.kodeReferral} onChange={(e) => setF((s) => ({ ...s, kodeReferral: e.target.value.toUpperCase() }))} maxLength={10} /></Field>
              <label className="check"><input type="checkbox" checked={f.setuju} onChange={set('setuju')} /><span>Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi, termasuk penggunaan data transaksi untuk poin dan penawaran.</span></label>
            </>}
            {!daftar && <div style={{ textAlign: 'right', marginTop: -6 }}><Link to="/lupa-password" className="small" style={{ color: 'var(--muted)' }}>Lupa password?</Link></div>}
            {err && <div className="alert bad" role="alert">{err}</div>}
            <button className="btn btn-dark btn-block" style={{ minHeight: 48 }} disabled={busy}>{busy ? 'Memproses…' : daftar ? 'Buat akun' : 'Masuk'}<Icon name="arrow" size={16} /></button>
            <div className="divider">atau</div>
            <TombolGoogle label={daftar ? 'Daftar dengan Google' : 'Masuk dengan Google'} kodeReferral={f.kodeReferral} onDone={selesai} onError={setErr} />
          </form>
          <p className="small muted" style={{ textAlign: 'center', marginTop: 22 }}>
            {daftar ? <>Sudah punya akun? <Link to="/masuk" style={{ fontWeight: 600, color: 'var(--ink)' }}>Masuk</Link></> : <>Belum punya akun? <Link to="/daftar" style={{ fontWeight: 600, color: 'var(--ink)' }}>Daftar</Link></>}
          </p>
          <p className="small" style={{ textAlign: 'center' }}><Link to="/" style={{ color: 'var(--muted)' }}>Tanya Uni Bot tanpa login</Link></p>
        </div>
      </section>
    </div>
  );
}
