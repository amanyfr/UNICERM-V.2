import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Empty, TierBadge, SegmenBadge, StatusTiket, Confirm, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, L, rupiah, tgl } from '../../format.js';

const SEG = ['PROSPEK', 'BARU', 'LOYAL', 'REGULER', 'BERISIKO', 'TIDAK_AKTIF'];
// FR-D7, FR-D8
export function CustomerList() {
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  const nav = useNavigate();
  const [q, setQ] = useState({ segmen: '', tier: '', cari: '', hapus: '' });
  const [cari, setCari] = useState('');
  const { data, loading, error, muat } = useApi('/customer', q);
  const base = admin ? '/admin/customer' : '/cs/customer';
  return (
    <StaffShell title="Customer" desc={admin ? 'Profil lengkap, segmen, tier, dan permintaan hapus akun.' : 'Data customer ditampilkan tersamar untuk melindungi privasi.'}>
      <div className="row wrap" style={{ gap: 10, marginBottom: 16 }}>
        <button className={`card tight`} style={{ cursor: 'pointer', borderColor: !q.segmen ? 'var(--ink)' : undefined }} onClick={() => setQ({ ...q, segmen: '' })}><div className="tiny muted">Semua</div><strong style={{ fontSize: 20 }}>{data ? Object.values(data.perSegmen).reduce((a, b) => a + b, 0) : '–'}</strong></button>
        {SEG.map((s) => <button key={s} className="card tight" style={{ cursor: 'pointer', textAlign: 'left', borderColor: q.segmen === s ? 'var(--ink)' : undefined }} onClick={() => setQ({ ...q, segmen: s })}><div className="tiny muted">{L.segmen[s]}</div><strong style={{ fontSize: 20 }}>{data?.perSegmen[s] ?? 0}</strong></button>)}
      </div>
      <div className="card">
        <div className="row wrap between" style={{ gap: 10, marginBottom: 12 }}>
          <div className="row wrap" style={{ gap: 8 }}>
            <select className="select pill" style={{ width: 'auto' }} value={q.tier} onChange={(e) => setQ({ ...q, tier: e.target.value })} aria-label="Tier"><option value="">Semua tier</option>{Object.entries(L.tier).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            {admin && <label className="check" style={{ alignItems: 'center' }}><input type="checkbox" checked={q.hapus === '1'} onChange={(e) => setQ({ ...q, hapus: e.target.checked ? '1' : '' })} />Minta hapus akun</label>}
          </div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); setQ({ ...q, cari }); }}><input className="input pill" placeholder="Cari nama, username, email, WA" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari customer" style={{ width: 260 }} /><button className="btn btn-dark btn-sm" aria-label="Cari"><Icon name="search" size={15} /></button></form>
        </div>
        {loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={muat} /> : data.customer.length === 0 ? <Empty title="Tidak ada customer" /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Customer</th><th>Kontak</th><th>Tier</th><th>Segmen</th><th style={{ textAlign: 'right' }}>Poin</th><th style={{ textAlign: 'right' }}>Transaksi</th><th>Terakhir</th></tr></thead>
            <tbody>{data.customer.map((c) => (
              <tr key={c.id} className="click" onClick={() => nav(`${base}/${c.id}`)}>
                <td><Link to={`${base}/${c.id}`} onClick={(e) => e.stopPropagation()} style={{ textDecoration: 'none', fontWeight: 600 }}>{c.nama}</Link><div className="tiny muted">@{c.username}{c.hapusAkunDimintaPada && <span className="badge bad" style={{ height: 18, marginLeft: 6 }}>minta hapus</span>}</div></td>
                <td className="small">{c.email}<div className="tiny muted">{c.noWhatsapp || '—'}</div></td>
                <td><TierBadge tier={c.tier} /></td>
                <td><SegmenBadge s={c.segmen} /></td>
                <td style={{ textAlign: 'right' }}>{angka(c.saldoPoin)}</td>
                <td style={{ textAlign: 'right' }}>{c.jumlahTransaksi}</td>
                <td className="small">{tgl(c.transaksiTerakhirPada)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </StaffShell>
  );
}

export function CustomerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  const toast = useToast();
  const { data, loading, error, muat } = useApi(`/customer/${id}`);
  const [hapus, setHapus] = useState(false);
  const [batal, setBatal] = useState(null);
  if (loading && !data) return <StaffShell title="Customer"><Loading /></StaffShell>;
  if (error) return <StaffShell title="Customer"><ErrorBox error={error} /></StaffShell>;
  const c = data.customer;
  const base = admin ? '/admin' : '/cs';
  return (
    <StaffShell title={c.nama} desc={<><Link to={`${base}/customer`} style={{ color: '#fff' }}>← Customer</Link> · @{c.username} · bergabung {tgl(c.tanggalDaftar)}</>}>
      {c.hapusAkunDimintaPada && !c.hapusAkunDiprosesPada && <div className="card tight row wrap between" style={{ marginBottom: 16, background: 'var(--bad-bg)' }}>
        <span><strong>Permintaan hapus akun</strong> sejak {tgl(c.hapusAkunDimintaPada)} · batas proses {tgl(c.batasHapus)}</span>
        {admin && <button className="btn btn-danger btn-sm" onClick={() => setHapus(true)}>Proses hapus akun</button>}
      </div>}
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card tight stat"><span className="l">Tier</span><span><TierBadge tier={c.tier} /></span></div>
        <div className="card tight stat"><span className="l">Segmen</span><span><SegmenBadge s={c.segmen} /> <span className="small muted">{L.status[c.statusAktivitas]}</span></span></div>
        <div className="card tight stat"><span className="l">Saldo poin</span><span className="v">{angka(c.saldoPoin)}</span><span className="tiny muted">terkumpul {angka(c.totalPoinTerkumpul)}</span></div>
        <div className="card tight stat"><span className="l">Kontak</span><span className="small">{c.email}<br />{c.noWhatsapp || 'WA belum diisi'}</span></div>
      </div>
      <div className="grid g2">
        <div className="card">
          <h2 className="h3" style={{ marginBottom: 8 }}>Transaksi</h2>
          {data.transaksi.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Tanggal</th><th>Pesanan</th><th style={{ textAlign: 'right' }}>Nilai</th><th style={{ textAlign: 'right' }}>Poin</th>{admin && <th />}</tr></thead>
            <tbody>{data.transaksi.map((t) => <tr key={t.id} style={{ opacity: t.dibatalkanPada ? .5 : 1 }}><td className="small">{tgl(t.tanggal)}</td><td>{t.produk}<div className="tiny muted">{L.kanal[t.kanal]} · <span className="mono">{t.nomorPesanan}</span>{t.dibatalkanPada ? ' · dibatalkan' : ''}</div></td><td style={{ textAlign: 'right' }}>{rupiah(t.nilai)}</td><td style={{ textAlign: 'right' }}>+{t.poinDiberikan}</td>
              {admin && <td>{!t.dibatalkanPada && <button className="btn btn-ghost btn-sm" onClick={() => setBatal(t)}>Batalkan</button>}</td>}</tr>)}</tbody></table></div> : <Empty title="Belum ada transaksi" />}
        </div>
        <div className="stack">
          <div className="card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Tiket</h2>
            {data.tiket.length ? <div className="list">{data.tiket.map((t) => <Link key={t.id} to={`${base}/tiket/${t.id}`} className="item"><div className="grow small"><span className="mono muted">{t.nomorTiket}</span> {t.judul}<div className="tiny muted">{tgl(t.dibuatPada)}</div></div><StatusTiket status={t.status} /></Link>)}</div> : <p className="small muted">Belum ada tiket.</p>}
          </div>
          <div className="card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Kode penukaran</h2>
            {data.penukaran.length ? <div className="list">{data.penukaran.map((p) => <div key={p.id} className="item"><div className="grow small"><span className="mono" style={{ fontWeight: 600 }}>{p.kode}</span> · {p.benefit.nama}</div><span className="badge">{L.penukaran[p.status]}</span></div>)}</div> : <p className="small muted">Belum ada penukaran.</p>}
          </div>
          {admin && data.riwayatPoin.length > 0 && <div className="card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Riwayat poin</h2>
            <div className="list">{data.riwayatPoin.slice(0, 12).map((r) => <div key={r.id} className="item small"><div className="grow">{r.keterangan || L.sumber[r.sumber]}<div className="tiny muted">{tgl(r.dibuatPada)}</div></div><strong style={{ color: r.jumlah > 0 ? 'var(--ok)' : 'var(--bad)' }}>{r.jumlah > 0 ? '+' : ''}{r.jumlah}</strong></div>)}</div>
            {c.persetujuanDataPada && <p className="tiny muted" style={{ marginTop: 10 }}>Persetujuan data {c.versiPersetujuan} pada {tgl(c.persetujuanDataPada)} · kode referral {c.kodeReferral}</p>}
          </div>}
        </div>
      </div>
      {hapus && <Confirm title="Proses hapus akun?" danger yes="Hapus data pribadi" onClose={() => setHapus(false)} onYes={async () => { await api.post(`/customer/${id}/hapus`); toast('Akun dihapus dan data pribadi dianonimkan'); muat(); }}>Nama, email, WhatsApp, dan login customer dihapus permanen. Transaksi tetap tersimpan tanpa identitas.</Confirm>}
      {batal && <Confirm title="Batalkan transaksi?" danger yes="Batalkan transaksi" onClose={() => setBatal(null)} onYes={async () => { await api.post(`/transaksi/${batal.id}/batal`, {}); toast('Transaksi dibatalkan, poin dikurangi'); muat(); }}>{batal.nomorPesanan} · {rupiah(batal.nilai)}. Poin {batal.poinDiberikan} akan dikurangi dari customer.</Confirm>}
    </StaffShell>
  );
}
