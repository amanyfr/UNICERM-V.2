import { useState } from 'react';
import { api } from '../../api.js';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, Field, Empty, useToast } from '../../components/ui.jsx';
import { angka, L, rupiah, tgl } from '../../format.js';

// FR-D4: klaim pesanan Shopee / TikTok Shop.
export default function Klaim() {
  const { data, loading, muat } = useApi('/me/klaim');
  const toast = useToast();
  const [f, setF] = useState({ kanal: 'SHOPEE', nomorPesanan: '' });
  const [hasil, setHasil] = useState(null);
  const [busy, setBusy] = useState(false);
  const kirim = async (e) => {
    e.preventDefault(); setBusy(true); setHasil(null);
    try { const r = await api.post('/me/klaim', f); setHasil(r); setF({ ...f, nomorPesanan: '' }); muat(); }
    catch (e2) { toast(e2.message, 'bad'); } finally { setBusy(false); }
  };
  const warna = { BERHASIL: 'ok', MENUNGGU: 'warn', GAGAL: 'bad' };
  return (
    <CustomerShell kicker="Marketplace" title="Klaim pesanan">
      <div className="grid g-side">
        <div className="stack">
          <form className="card col" style={{ gap: 14 }} onSubmit={kirim}>
            <div><h2 className="h2">Hubungkan pesanan marketplace</h2><p className="muted small" style={{ margin: '4px 0 0' }}>Masukkan satu nomor pesanan. Semua pesanan lain dari username yang sama ikut terhubung dan poinnya masuk.</p></div>
            <div className="tabs" role="radiogroup" aria-label="Marketplace">
              {['SHOPEE', 'TIKTOK_SHOP'].map((k) => <button type="button" key={k} role="radio" className="tab" aria-selected={f.kanal === k} aria-checked={f.kanal === k} onClick={() => setF({ ...f, kanal: k })}>{L.kanal[k]}</button>)}
            </div>
            <Field label="Nomor pesanan" hint={f.kanal === 'SHOPEE' ? 'contoh 2412019KX7T3' : 'contoh 576120044718823'}>
              <input className="input mono" value={f.nomorPesanan} onChange={(e) => setF({ ...f, nomorPesanan: e.target.value.toUpperCase().trim() })} required />
            </Field>
            {hasil && <div className={`alert ${hasil.status === 'BERHASIL' ? 'ok' : hasil.status === 'GAGAL' ? 'bad' : 'info'}`} role="status">{hasil.pesan}</div>}
            <button className="btn btn-dark" disabled={busy || !f.nomorPesanan}>{busy ? 'Mencocokkan…' : 'Klaim pesanan'}</button>
          </form>
          <div className="card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Riwayat klaim</h2>
            {loading ? <Loading /> : data.klaim.length ? <div className="list">{data.klaim.map((k) => (
              <div className="item" key={k.id}><div className="grow"><span className="mono" style={{ fontWeight: 600 }}>{k.nomorPesanan}</span><div className="small muted">{L.kanal[k.kanal]} · {tgl(k.dibuatPada)}{k.catatan ? ` · ${k.catatan}` : ''}</div></div><span className={`badge ${warna[k.status]}`}>{L.klaim[k.status]}</span></div>
            ))}</div> : <Empty title="Belum ada klaim" icon="bag" />}
          </div>
        </div>
        <div className="card">
          <h2 className="h3" style={{ marginBottom: 6 }}>Transaksi terhubung</h2>
          {loading ? <Loading /> : data.transaksi.length ? <div className="list">{data.transaksi.map((t) => (
            <div className="item" key={t.id}><div className="grow"><div style={{ fontWeight: 500 }}>{t.produk || t.nomorPesanan}</div><div className="tiny muted">{L.kanal[t.kanal]} · {tgl(t.tanggal)} · {rupiah(t.nilai)}{t.dibatalkanPada ? ' · dibatalkan' : ''}</div></div><strong style={{ color: 'var(--ok)' }}>+{angka(t.poinDiberikan)}</strong></div>
          ))}</div> : <Empty title="Belum ada transaksi" />}
          <p className="tiny muted" style={{ marginTop: 12 }}>Transaksi WhatsApp terhubung otomatis lewat nomor WA di profil. Klaim yang belum ditemukan menunggu impor data toko paling lama 30 hari.</p>
        </div>
      </div>
    </CustomerShell>
  );
}
