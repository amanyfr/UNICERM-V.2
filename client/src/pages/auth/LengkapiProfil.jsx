import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { Field, useToast } from '../../components/ui.jsx';
import { Blobs } from '../../components/Shells.jsx';
import Orb from '../../components/Orb.jsx';
import Icon, { Aster } from '../../components/Icon.jsx';

// FR-A5: lengkapi profil setelah daftar; boleh dilewati.
export default function LengkapiProfil() {
  const { user, muat } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [wa, setWa] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const simpan = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api.patch('/me/profil', { noWhatsapp: wa, lengkapi: true });
      await muat();
      toast(r.terhubung?.jumlah ? `${r.terhubung.jumlah} transaksi WhatsApp terhubung · +${r.terhubung.poin} poin` : 'Profil tersimpan');
      nav('/beranda');
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  const BEN = [['star', '50 poin selamat datang', 'Langsung masuk ke saldo saat akun dibuat'], ['phone', 'Transaksi WhatsApp tercatat otomatis', 'Poin masuk tanpa perlu klaim manual'], ['ticket', 'Tiket tersambung ke akunmu', 'Pantau keluhan lewat nomor yang sama']];
  return (
    <div className="cream-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <Blobs />
      <div style={{ width: 'min(520px, 100%)' }}>
        <div className="row" style={{ gap: 8, marginBottom: 24 }}><Aster size={20} /><span className="wordmark" style={{ fontSize: 24 }}>UNICeRM</span></div>
        <div className="card" style={{ padding: 28 }}>
          <div className="row" style={{ gap: 14, marginBottom: 18 }}><Orb size={52} glow /><div><p className="kicker">Hai, {user?.nama?.split(' ')[0]}</p><h1 className="h2" style={{ fontSize: 22 }}>Lengkapi profilmu</h1></div></div>
          <div className="col" style={{ gap: 12, marginBottom: 22 }}>
            {BEN.map(([ic, t, d]) => <div key={t} className="row top" style={{ gap: 12 }}><span className="icon-btn" style={{ width: 36, height: 36, background: 'var(--warn-bg)', border: 0 }}><Icon name={ic} size={16} /></span><div><strong>{t}</strong><div className="small muted">{d}</div></div></div>)}
          </div>
          <form className="col" style={{ gap: 14 }} onSubmit={simpan}>
            <Field label="Nomor WhatsApp" hint="dipakai untuk mencocokkan transaksi WA"><input className="input" inputMode="tel" placeholder="0812xxxxxxxx" value={wa} onChange={(e) => setWa(e.target.value)} autoFocus /></Field>
            {err && <div className="alert bad" role="alert">{err}</div>}
            <button className="btn btn-dark btn-block" disabled={busy || !wa.trim()}>{busy ? 'Menyimpan…' : 'Simpan dan lanjut'}</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={async () => { await api.patch('/me/profil', { lengkapi: true }).catch(() => {}); nav('/beranda'); }}>Lewati dulu</button>
          </form>
        </div>
      </div>
    </div>
  );
}
