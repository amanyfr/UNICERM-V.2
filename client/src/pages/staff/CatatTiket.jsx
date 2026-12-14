import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { Field, useToast } from '../../components/ui.jsx';
import { L } from '../../format.js';

const PRIOR = { PRODUK_RUSAK: 'TINGGI', PEMBAYARAN: 'TINGGI', PHOTOBOOTH: 'TINGGI', PESANAN: 'SEDANG', LAINNYA: 'SEDANG', POIN_AKUN: 'RENDAH' };
// FR-C2: CS mencatat keluhan dari WhatsApp, Shopee, atau TikTok Shop.
export default function CatatTiket() {
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ kanalAsal: 'WHATSAPP', brand: 'UNI_GIFT_STUDIO', namaKontak: '', kontak: '', nomorPesanan: '', kategori: 'PESANAN', judul: '', keluhan: '', mendesak: false });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const p = f.mendesak ? (PRIOR[f.kategori] === 'RENDAH' ? 'SEDANG' : 'TINGGI') : PRIOR[f.kategori];
  return (
    <StaffShell title="Catat tiket" desc="Keluhan dari WhatsApp, Shopee, atau TikTok Shop dicatat di sini agar masuk antrean dan batas waktu 24 jam.">
      <form className="card" style={{ maxWidth: 860 }} onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try { const r = await api.post('/tiket', f); toast(`Tiket ${r.tiket.nomorTiket} dibuat`); nav(`/cs/tiket/${r.tiket.id}`); } catch (e2) { toast(e2.message, 'bad'); } finally { setBusy(false); }
      }}>
        <div className="grid g2">
          <Field label="Kanal asal"><select className="select" value={f.kanalAsal} onChange={set('kanalAsal')}>{['WHATSAPP', 'SHOPEE', 'TIKTOK_SHOP'].map((k) => <option key={k} value={k}>{L.kanal[k]}</option>)}</select></Field>
          <Field label="Brand"><select className="select" value={f.brand} onChange={set('brand')}><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option><option value="UNI_SMILES">Uni-Smiles</option></select></Field>
          <Field label="Nama customer"><input className="input" value={f.namaKontak} onChange={set('namaKontak')} required /></Field>
          <Field label="Email atau nomor WhatsApp" hint="dipakai untuk menghubungkan ke akun"><input className="input" value={f.kontak} onChange={set('kontak')} required /></Field>
          <Field label="Kategori"><select className="select" value={f.kategori} onChange={set('kategori')}>{Object.entries(L.kategori).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Nomor pesanan" hint="opsional"><input className="input mono" value={f.nomorPesanan} onChange={set('nomorPesanan')} /></Field>
        </div>
        <div className="col" style={{ gap: 14, marginTop: 14 }}>
          <Field label="Judul singkat"><input className="input" value={f.judul} onChange={set('judul')} maxLength={80} required placeholder="Contoh: Hampers datang penyok" /></Field>
          <Field label="Isi keluhan"><textarea className="textarea" value={f.keluhan} onChange={set('keluhan')} required rows={4} /></Field>
          <label className="check"><input type="checkbox" checked={f.mendesak} onChange={set('mendesak')} /><span>Mendesak (misalnya acara photobooth ≤ 48 jam lagi) — prioritas naik satu tingkat</span></label>
          <div className="row between wrap">
            <span className="small muted">Prioritas otomatis: <strong>{L.prioritas[p]}</strong> · batas waktu 24 jam</span>
            <button className="btn btn-dark" disabled={busy}>{busy ? 'Menyimpan…' : 'Buat tiket'}</button>
          </div>
        </div>
      </form>
    </StaffShell>
  );
}
