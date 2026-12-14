import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { Field, useToast } from '../../components/ui.jsx';
import { Blobs } from '../../components/Shells.jsx';
import { Aster } from '../../components/Icon.jsx';

function Kotak({ kicker, title, children }) {
  return (
    <div className="cream-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <Blobs />
      <div style={{ width: 'min(440px, 100%)' }}>
        <Link to="/masuk" className="row" style={{ gap: 8, marginBottom: 24, textDecoration: 'none' }}><Aster size={20} /><span className="wordmark" style={{ fontSize: 24 }}>UNICeRM</span></Link>
        <div className="card" style={{ padding: 28 }}><p className="kicker">{kicker}</p><h1 className="h2" style={{ fontSize: 22, marginBottom: 16 }}>{title}</h1>{children}</div>
      </div>
    </div>
  );
}

// FR-A8
export function LupaPassword() {
  const [email, setEmail] = useState('');
  const [pesan, setPesan] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Kotak kicker="Lupa password" title="Atur ulang password">
      {pesan ? <><div className="alert ok">{pesan}</div><Link to="/masuk" className="btn btn-dark btn-block" style={{ marginTop: 16 }}>Kembali ke halaman masuk</Link></> : (
        <form className="col" style={{ gap: 14 }} onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { setPesan((await api.post('/auth/lupa-password', { email })).pesan); } finally { setBusy(false); } }}>
          <p className="muted" style={{ margin: 0 }}>Masukkan email akunmu. Kami kirim tautan untuk membuat password baru (berlaku 60 menit).</p>
          <Field label="Email"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
          <button className="btn btn-dark btn-block" disabled={busy || !email}>Kirim tautan</button>
          <Link to="/masuk" className="btn btn-ghost btn-block">Batal</Link>
        </form>
      )}
    </Kotak>
  );
}

export function AturUlang() {
  const { token } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  return (
    <Kotak kicker="Password baru" title="Buat password baru">
      <form className="col" style={{ gap: 14 }} onSubmit={async (e) => {
        e.preventDefault(); setErr('');
        if (pw !== pw2) return setErr('Konfirmasi password tidak sama');
        try { await api.post('/auth/atur-ulang-password', { token, password: pw }); toast('Password diperbarui. Silakan masuk.'); nav('/masuk'); } catch (e2) { setErr(e2.message); }
      }}>
        <Field label="Password baru" hint="minimal 8 karakter"><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required autoComplete="new-password" /></Field>
        <Field label="Ulangi password"><input className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required autoComplete="new-password" /></Field>
        {err && <div className="alert bad" role="alert">{err}</div>}
        <button className="btn btn-dark btn-block">Simpan password</button>
      </form>
    </Kotak>
  );
}

// FR-F10
export function BerhentiLangganan() {
  const { token } = useParams();
  const [st, setSt] = useState({ loading: true });
  useEffect(() => { api.post(`/auth/berhenti-langganan/${token}`).then((r) => setSt({ ok: true, email: r.email })).catch((e) => setSt({ err: e.message })); }, [token]);
  return (
    <Kotak kicker="Email promo" title={st.ok ? 'Kamu sudah berhenti berlangganan' : 'Berhenti berlangganan'}>
      {st.loading && <p className="muted">Memproses…</p>}
      {st.ok && <p className="muted">Email promo tidak akan dikirim lagi ke {st.email}. Email penting seperti status tiket tetap dikirim. Kamu bisa mengaktifkannya lagi di Profil.</p>}
      {st.err && <div className="alert bad">{st.err}</div>}
      <Link to="/masuk" className="btn btn-dark btn-block" style={{ marginTop: 12 }}>Ke UNICeRM</Link>
    </Kotak>
  );
}
