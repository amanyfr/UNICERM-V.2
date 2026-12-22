import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, guestToken } from '../../api.js';
import { useAuth, beranda } from '../../auth.jsx';
import Icon, { Logo } from '../../components/Icon.jsx';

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
      window.google.accounts.id.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: Math.min(400, Math.max(240, ref.current.offsetWidth || 360)), locale: 'id' });
    };
    if (window.google?.accounts) return init();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = init;
    document.head.appendChild(s);
  }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  if (cfg?.googleClientId) return <div ref={ref} className="ax-google-gsi" />;
  return (
    <button type="button" className="ax-google" onClick={() => onError('Login Google belum dikonfigurasi. Admin perlu mengisi GOOGLE_CLIENT_ID di server.')}>
      <GoogleG />Lanjutkan dengan Google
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
    <div className="ax">
      <LatarKabur />
      <main className={`ax-card${daftar ? ' daftar' : ''}`}>
        <section className="ax-form">
          <Link to="/" className="ax-merek"><Logo size={30} /><span className="wordmark">UNICeRM</span></Link>
          <div className="ax-kepala">
            <h1>{daftar ? 'Daftar' : 'Masuk'}</h1>
            <p>{daftar ? 'Buat akun dan dapatkan 50 poin selamat datang.' : 'Selamat datang kembali di UNICeRM.'}</p>
          </div>
          <form className="ax-isian" onSubmit={kirim} noValidate>
            {daftar ? <>
              <div className="ax-dua">
                <label className="ax-field"><span>Nama lengkap</span><input className="ax-input" value={f.nama} onChange={set('nama')} autoComplete="name" required /></label>
                <label className="ax-field"><span>Username</span><input className="ax-input" value={f.username} onChange={(e) => setF((s) => ({ ...s, username: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '') }))} autoComplete="username" maxLength={30} required aria-describedby="hint-username" /></label>
              </div>
              <p id="hint-username" className="ax-hint" style={{ marginTop: -6 }}>Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah.</p>
              <label className="ax-field"><span>Email</span><input className="ax-input" type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></label>
            </> : (
              <label className="ax-field"><span>Email atau username</span><input className="ax-input" value={f.identitas} onChange={set('identitas')} autoComplete="username" required autoFocus /></label>
            )}
            <label className="ax-field">
              <span>Password{daftar && <em> · minimal 8 karakter</em>}</span>
              <div className="ax-pw">
                <input className="ax-input" type={lihat ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete={daftar ? 'new-password' : 'current-password'} required minLength={daftar ? 8 : undefined} />
                <button type="button" className="ax-mata" onClick={() => setLihat((v) => !v)} aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={lihat}><Icon name={lihat ? 'eyeoff' : 'eye'} size={18} /></button>
              </div>
            </label>
            {daftar && <>
              <label className="ax-field"><span>Kode referral <em>· opsional</em></span><input className="ax-input" value={f.kodeReferral} onChange={(e) => setF((s) => ({ ...s, kodeReferral: e.target.value.toUpperCase() }))} maxLength={10} /></label>
              <label className="check ax-setuju"><input type="checkbox" checked={f.setuju} onChange={set('setuju')} /><span>Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi, termasuk penggunaan data transaksi untuk poin dan penawaran.</span></label>
            </>}
            {err && <div className="alert bad" role="alert">{err}</div>}
            <button className="ax-tombol" disabled={busy}>{busy ? 'Memproses…' : daftar ? 'Buat akun' : 'Masuk'}</button>
            <div className="ax-atau">atau {daftar ? 'daftar' : 'masuk'} dengan</div>
            <div className="ax-google-baris">
              <TombolGoogle label={daftar ? 'Daftar dengan Google' : 'Masuk dengan Google'} kodeReferral={f.kodeReferral} onDone={selesai} onError={setErr} />
            </div>
            {!daftar && <Link to="/lupa-password" className="ax-tautan">Lupa username atau password?</Link>}
          </form>
          <p className="ax-ganti">
            {daftar ? <>Sudah punya akun? <Link to="/masuk">Masuk</Link></> : <>Belum punya akun? <Link to="/daftar">Daftar</Link></>}
            <span aria-hidden="true"> · </span><Link to="/" className="ax-redup">Tanya Uni Bot tanpa login</Link>
          </p>
        </section>
        <aside className="ax-seni" aria-hidden="true">
          <LapisanKertas />
          <div className="ax-seni-isi">
            <Logo size={64} />
            <h2>Satu akun untuk Uni-Smiles dan Uni Gift Studio.</h2>
            <p>Tanya Uni Bot kapan saja, pantau tiket, dan kumpulkan poin dari setiap transaksi.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}

// Latar halaman: bentuk kuning-amber dan logo besar yang dikaburkan, seperti foto dengan fokus dangkal.
function LatarKabur() {
  return (
    <div className="ax-latar" aria-hidden="true">
      <i className="k1" /><i className="k2" /><i className="k3" />
      <Logo size={260} style={{ position: 'absolute', left: '-60px', top: '-40px', filter: 'blur(14px)', opacity: 0.55, transform: 'rotate(-14deg)' }} />
      <Logo size={340} style={{ position: 'absolute', right: '-90px', bottom: '-110px', filter: 'blur(18px)', opacity: 0.5, transform: 'rotate(12deg)' }} />
      <Logo size={120} style={{ position: 'absolute', right: '12%', top: '6%', filter: 'blur(8px)', opacity: 0.4, transform: 'rotate(18deg)' }} />
    </div>
  );
}

// Lapisan kertas bergelombang: putih (paling depan), krem, kuning, amber, lalu foto charcoal di belakang.
const WARNA_LAPIS = ['#E2A44A', '#F9D02C', '#F7E8C6', '#FFFFFF'];
function gelombang(k) {
  const d = (3 - k) * 22; // lapisan belakang menjorok lebih jauh ke kanan
  const b = (3 - k) * 20; // dan sedikit lebih rendah di bawah
  const x = (v) => v + d, y = (v) => v - b;
  return `M0 0 H${x(122)} C${x(84)} 62 ${x(170)} 112 ${x(124)} 176 S${x(48)} 286 ${x(112)} 338 S${x(200)} 414 ${x(140)} ${y(470)} C${x(102)} ${y(508)} ${x(190)} ${y(552)} ${x(286)} ${y(532)} S400 ${y(516)} 400 ${y(516)} V600 H0 Z`;
}
function LapisanKertas() {
  return (
    <svg className="ax-lapis" viewBox="0 0 400 600" preserveAspectRatio="none">
      <defs>
        <filter id="ax-bayang" x="-10%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="7" dy="6" stdDeviation="7" floodColor="#3A2A0A" floodOpacity="0.32" />
        </filter>
      </defs>
      {WARNA_LAPIS.map((w, k) => <path key={k} d={gelombang(k)} fill={w} filter="url(#ax-bayang)" />)}
    </svg>
  );
}
