import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Field, Modal, useToast, Empty, Tabs } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { L, rupiah, tgl, tglJam } from '../../format.js';

function FormWA({ onDone }) {
  const toast = useToast();
  const kosong = { brand: 'UNI_GIFT_STUDIO', noWhatsapp: '', nilai: '', produk: '', nomorPesanan: '', tanggal: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) };
  const [f, setF] = useState(kosong);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card col" style={{ gap: 14 }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      try {
        const r = await api.post('/transaksi/whatsapp', { ...f, nilai: Number(String(f.nilai).replace(/\D/g, '')), tanggal: f.tanggal ? new Date(f.tanggal + 'T12:00:00+07:00') : undefined });
        toast(r.customer ? `Tercatat · terhubung ke ${r.customer.nama} (+${r.poin} poin)` : 'Tercatat · belum ada akun dengan nomor ini');
        setF(kosong); onDone();
      } catch (e2) { toast(e2.message, 'bad'); } finally { setBusy(false); }
    }}>
      <div><h2 className="h2">Catat transaksi WhatsApp</h2><p className="small muted" style={{ margin: '4px 0 0' }}>Poin masuk otomatis bila nomor WA terdaftar di akun customer.</p></div>
      <div className="grid g2">
        <Field label="Brand"><select className="select" value={f.brand} onChange={set('brand')}><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option><option value="UNI_SMILES">Uni-Smiles</option></select></Field>
        <Field label="Nomor WhatsApp customer"><input className="input" inputMode="tel" value={f.noWhatsapp} onChange={set('noWhatsapp')} placeholder="0812xxxxxxxx" required /></Field>
        <Field label="Nilai transaksi (Rp)"><input className="input" inputMode="numeric" value={f.nilai ? Number(String(f.nilai).replace(/\D/g, '')).toLocaleString('id-ID') : ''} onChange={set('nilai')} required /></Field>
        <Field label="Tanggal"><input className="input" type="date" value={f.tanggal} onChange={set('tanggal')} max={new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)} /></Field>
        <Field label="Produk / paket"><input className="input" value={f.produk} onChange={set('produk')} /></Field>
        <Field label="Nomor pesanan" hint="kosongkan untuk dibuat otomatis"><input className="input mono" value={f.nomorPesanan} onChange={set('nomorPesanan')} /></Field>
      </div>
      <div><button className="btn btn-dark" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan transaksi'}</button></div>
    </form>
  );
}

function Impor({ onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ kanal: 'SHOPEE', brand: 'UNI_GIFT_STUDIO', file: null });
  const [pra, setPra] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [busy, setBusy] = useState(false);
  const form = () => { const d = new FormData(); d.append('kanal', f.kanal); d.append('brand', f.brand); d.append('file', f.file); return d; };
  return (
    <div className="card col" style={{ gap: 14 }}>
      <div><h2 className="h2">Impor Shopee / TikTok Shop</h2><p className="small muted" style={{ margin: '4px 0 0' }}>Unggah file ekspor pesanan (.xlsx atau .csv). Hanya pesanan berstatus selesai yang disimpan; duplikat dilewati.</p></div>
      <div className="grid g3">
        <Field label="Marketplace"><select className="select" value={f.kanal} onChange={(e) => { setF({ ...f, kanal: e.target.value }); setPra(null); }}><option value="SHOPEE">Shopee</option><option value="TIKTOK_SHOP">TikTok Shop</option></select></Field>
        <Field label="Brand"><select className="select" value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })}><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option><option value="UNI_SMILES">Uni-Smiles</option></select></Field>
        <Field label="File"><input className="input" style={{ paddingTop: 10 }} type="file" accept=".xlsx,.xls,.csv" onChange={(e) => { setF({ ...f, file: e.target.files[0] }); setPra(null); setHasil(null); }} /></Field>
      </div>
      <div className="row wrap">
        <button className="btn btn-light" disabled={!f.file || busy} onClick={async () => { setBusy(true); try { setPra(await api('/transaksi/impor/pratinjau', { method: 'POST', form: form() })); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } }}><Icon name="search" size={16} />Pratinjau</button>
        <button className="btn btn-dark" disabled={!pra || !pra.valid || busy} onClick={async () => { setBusy(true); try { const r = await api('/transaksi/impor', { method: 'POST', form: form() }); setHasil(r); setPra(null); onDone(); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } }}><Icon name="upload" size={16} />Simpan {pra?.valid ?? ''} transaksi</button>
      </div>
      {pra && <>
        <div className="row wrap" style={{ gap: 8 }}><span className="badge">{pra.jumlahBaris} baris</span><span className="badge ok">{pra.valid} valid</span><span className="badge warn">{pra.dilewati} dilewati</span><span className="badge bad">{pra.gagal} gagal</span></div>
        <div className="table-wrap" style={{ maxHeight: 320, overflow: 'auto' }}><table className="table"><thead><tr><th>Baris</th><th>No. pesanan</th><th>Username</th><th>Produk</th><th style={{ textAlign: 'right' }}>Nilai</th><th>Tanggal</th><th>Hasil</th></tr></thead>
          <tbody>{pra.baris.map((b) => <tr key={b.baris}><td>{b.baris}</td><td className="mono small">{b.nomorPesanan}</td><td className="small">{b.username}</td><td className="small">{b.produk}</td><td style={{ textAlign: 'right' }}>{rupiah(b.nilai)}</td><td className="small">{tgl(b.tanggal)}</td><td><span className={`badge ${b.hasil === 'valid' ? 'ok' : b.hasil === 'gagal' ? 'bad' : 'warn'}`}>{b.hasil}</span>{b.alasan && <div className="tiny muted">{b.alasan}</div>}</td></tr>)}</tbody></table></div>
      </>}
      {hasil && <div className="alert ok">Impor selesai: {hasil.valid} transaksi disimpan, {hasil.dilewati} dilewati, {hasil.gagal} gagal. {hasil.otomatis} transaksi langsung terhubung ke akun customer, {hasil.klaimCocok} klaim tertunda cocok.</div>}
    </div>
  );
}

// FR-D1–D3, FR-D9
export default function Transaksi() {
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  const [q, setQ] = useState({ kanal: '', klaim: '', cari: '', halaman: 1 });
  const [cari, setCari] = useState('');
  const [tab, setTab] = useState(admin ? 'impor' : 'wa');
  const [batch, setBatch] = useState(null);
  const { data, loading, muat } = useApi('/transaksi', q);
  return (
    <StaffShell title={admin ? 'Transaksi & impor' : 'Transaksi WhatsApp'} desc="Setiap transaksi yang terhubung ke akun customer menghasilkan poin otomatis.">
      <div className="grid g-side">
        <div className="stack">
          {admin && <Tabs value={tab} onChange={setTab} items={[{ value: 'impor', label: 'Impor marketplace' }, { value: 'wa', label: 'Catat WhatsApp' }]} />}
          {tab === 'impor' && admin ? <Impor onDone={muat} /> : <FormWA onDone={muat} />}
          <div className="card">
            <div className="row wrap between" style={{ gap: 8, marginBottom: 12 }}>
              <h2 className="h3">Daftar transaksi</h2>
              <div className="row wrap" style={{ gap: 8 }}>
                <select className="select pill" style={{ width: 'auto' }} value={q.kanal} onChange={(e) => setQ({ ...q, kanal: e.target.value, halaman: 1 })} aria-label="Kanal"><option value="">Semua kanal</option>{['WHATSAPP', 'SHOPEE', 'TIKTOK_SHOP'].map((k) => <option key={k} value={k}>{L.kanal[k]}</option>)}</select>
                <select className="select pill" style={{ width: 'auto' }} value={q.klaim} onChange={(e) => setQ({ ...q, klaim: e.target.value, halaman: 1 })} aria-label="Status"><option value="">Semua status</option><option value="TERHUBUNG">Terhubung</option><option value="BELUM_TERHUBUNG">Belum terhubung</option></select>
                <form onSubmit={(e) => { e.preventDefault(); setQ({ ...q, cari, halaman: 1 }); }}><input className="input pill" style={{ width: 200 }} placeholder="Cari…" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari transaksi" /></form>
              </div>
            </div>
            {loading ? <Loading /> : data.transaksi.length === 0 ? <Empty title="Tidak ada transaksi" /> : (
              <div className="table-wrap"><table className="table"><thead><tr><th>Tanggal</th><th>Pesanan</th><th>Pembeli</th><th style={{ textAlign: 'right' }}>Nilai</th><th>Status</th></tr></thead>
                <tbody>{data.transaksi.map((t) => <tr key={t.id} style={{ opacity: t.dibatalkanPada ? .5 : 1 }}>
                  <td className="small">{tgl(t.tanggal)}</td>
                  <td>{t.produk || '—'}<div className="tiny muted">{L.kanal[t.kanal]} · <span className="mono">{t.nomorPesanan}</span></div></td>
                  <td className="small">{t.customer ? <Link to={`${admin ? '/admin' : '/cs'}/customer/${t.customer.id}`}>{t.customer.nama}</Link> : <span className="muted">{t.usernameMarketplace || t.noWhatsapp || '—'}</span>}</td>
                  <td style={{ textAlign: 'right' }}>{rupiah(t.nilai)}</td>
                  <td>{t.dibatalkanPada ? <span className="badge">Dibatalkan</span> : t.customerId ? <span className="badge ok">+{t.poinDiberikan} poin</span> : <span className="badge warn">Belum terhubung</span>}</td>
                </tr>)}</tbody></table></div>
            )}
            {data && data.jumlahHalaman > 1 && <div className="row between" style={{ marginTop: 12 }}><span className="small muted">{data.total} transaksi · halaman {data.halaman}/{data.jumlahHalaman}</span><div className="row"><button className="btn btn-light btn-sm" disabled={q.halaman <= 1} onClick={() => setQ({ ...q, halaman: q.halaman - 1 })}>Sebelumnya</button><button className="btn btn-light btn-sm" disabled={q.halaman >= data.jumlahHalaman} onClick={() => setQ({ ...q, halaman: q.halaman + 1 })}>Berikutnya</button></div></div>}
          </div>
        </div>
        <div className="card">
          <h2 className="h3" style={{ marginBottom: 6 }}>Riwayat impor</h2>
          {data?.batch.length ? <div className="list">{data.batch.map((b) => (
            <button key={b.id} className="item" style={{ border: 0, borderTop: '1px solid var(--line)', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }} onClick={() => setBatch(b)}>
              <span className="icon-btn" style={{ width: 36, height: 36, border: 0, background: 'var(--warn-bg)' }}><Icon name="upload" size={15} /></span>
              <div className="grow small"><strong>{b.namaFile}</strong><div className="tiny muted">{L.kanal[b.kanal]} · {tglJam(b.waktu)} · {b.diimporOleh.nama}</div></div>
              <span className="badge ok">{b.berhasil}</span>
            </button>
          ))}</div> : <p className="small muted">Belum ada impor.</p>}
          <p className="tiny muted" style={{ marginTop: 12 }}>Kolom yang dikenali: No. Pesanan / Order ID, Status Pesanan / Order Status, Username (Pembeli) / Buyer Username, Nama Produk, Total Pembayaran / Order Amount, Waktu Pesanan Dibuat / Created Time.</p>
        </div>
      </div>
      {batch && <Modal title={`Laporan impor · ${batch.namaFile}`} onClose={() => setBatch(null)} wide>
        <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}><span className="badge">{batch.jumlahBaris} baris</span><span className="badge ok">{batch.berhasil} berhasil</span><span className="badge warn">{batch.dilewati} dilewati</span><span className="badge bad">{batch.gagal} gagal</span></div>
        {batch.ringkasanError.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Baris</th><th>No. pesanan</th><th>Alasan</th></tr></thead><tbody>{batch.ringkasanError.map((e, i) => <tr key={i}><td>{e.baris}</td><td className="mono small">{e.nomorPesanan}</td><td className="small">{e.alasan}</td></tr>)}</tbody></table></div> : <p className="muted">Semua baris berhasil disimpan.</p>}
      </Modal>}
    </StaffShell>
  );
}
