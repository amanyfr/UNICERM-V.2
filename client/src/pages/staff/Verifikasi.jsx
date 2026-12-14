import { useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Confirm, useToast, TierBadge, Empty } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, L, tgl, tglJam } from '../../format.js';

// FR-E5, FR-E6
export default function Verifikasi() {
  const { user } = useAuth();
  const toast = useToast();
  const [kode, setKode] = useState('');
  const [hasil, setHasil] = useState(null);
  const [err, setErr] = useState('');
  const [batal, setBatal] = useState(false);
  const [nomor, setNomor] = useState('');
  const daftar = useApi('/kode');
  const cek = async (k = kode) => {
    setErr(''); setHasil(null); setNomor('');
    try { setHasil(await api.get(`/kode/${encodeURIComponent(k.trim().toUpperCase())}`)); } catch (e) { setErr(e.message); }
  };
  const p = hasil?.penukaran;
  const v = hasil?.voucher;
  const pakaiVoucher = async () => {
    try { await api.post(`/kode/${v.kodeVoucher}/pakai`, { nomorPesanan: nomor }); toast('Voucher ditandai dipakai'); cek(v.kodeVoucher); daftar.muat(); } catch (e) { toast(e.message, 'bad'); }
  };
  const terbaru = daftar.data ? [
    ...daftar.data.penukaran.map((x) => ({ key: `p${x.id}`, kode: x.kode, nama: x.customer.nama, isi: x.benefit.nama, jenis: 'Poin', ok: x.status === 'AKTIF', status: L.penukaran[x.status], waktu: x.dibuatPada || x.berlakuSampai })),
    ...daftar.data.voucher.map((x) => ({ key: `v${x.id}`, kode: x.kodeVoucher, nama: x.customer.nama, isi: x.campaign.materiJudul || x.campaign.nama, jenis: 'Voucher', ok: !x.dipakaiPada && new Date(x.berlakuSampai) > new Date(), status: x.dipakaiPada ? 'Dipakai' : new Date(x.berlakuSampai) > new Date() ? 'Aktif' : 'Kedaluwarsa', waktu: x.dipakaiPada || x.diklaimPada })),
  ].sort((a, b) => new Date(b.waktu || 0) - new Date(a.waktu || 0)).slice(0, 15) : [];
  return (
    <StaffShell title="Verifikasi kode" desc="Cek kode penukaran poin atau voucher campaign, lalu tandai dipakai saat transaksi.">
      <div className="grid g-side">
        <div className="stack">
          <form className="card row wrap" style={{ gap: 10 }} onSubmit={(e) => { e.preventDefault(); cek(); }}>
            <input className="input mono grow" style={{ fontSize: 20, minHeight: 54, letterSpacing: '.08em', minWidth: 200 }} placeholder="UNI-XXXXXX / HEMAT20-XXXX" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} aria-label="Kode penukaran atau voucher" autoFocus />
            <button className="btn btn-dark" style={{ minHeight: 54 }} disabled={!kode.trim()}><Icon name="search" size={16} />Cek kode</button>
          </form>
          {err && <div className="alert bad">{err}</div>}
          {p && (
            <div className="card col" style={{ gap: 12 }}>
              <div className="row between wrap"><span className="mono" style={{ fontSize: 26, fontWeight: 700 }}>{p.kode}</span>
                <span className={`badge ${hasil.bisaDipakai ? 'ok' : 'bad'}`}>{hasil.kedaluwarsa ? 'Kedaluwarsa' : L.penukaran[p.status]}</span></div>
              <h2 className="h2">{p.benefit.nama}</h2>
              <p className="muted" style={{ margin: 0 }}>{p.benefit.deskripsi}</p>
              <div className="grid g3 small">
                <div><span className="muted">Customer</span><div><strong>{p.customer.nama}</strong> <TierBadge tier={p.customer.tier} /></div></div>
                <div><span className="muted">Berlaku sampai</span><div>{tgl(p.berlakuSampai)}</div></div>
                <div><span className="muted">Poin</span><div>{angka(p.poin)}</div></div>
              </div>
              {p.dipakaiPada && <p className="small muted" style={{ margin: 0 }}>Dipakai {tglJam(p.dipakaiPada)} · diverifikasi {p.diverifikasiOleh?.nama}</p>}
              {hasil.bisaDipakai && <div className="row wrap">
                <button className="btn btn-dark" onClick={async () => { try { await api.post(`/kode/${p.kode}/pakai`); toast('Kode ditandai dipakai'); cek(p.kode); daftar.muat(); } catch (e) { toast(e.message, 'bad'); } }}><Icon name="check" size={16} />Tandai dipakai</button>
                {user.role === 'ADMIN' && <button className="btn btn-danger" onClick={() => setBatal(true)}>Batalkan & kembalikan poin</button>}
              </div>}
            </div>
          )}
          {v && (
            <div className="card col" style={{ gap: 12 }}>
              <div className="row between wrap"><span className="mono" style={{ fontSize: 26, fontWeight: 700 }}>{v.kodeVoucher}</span>
                <span className={`badge ${hasil.bisaDipakai ? 'ok' : 'bad'}`}>{v.dipakaiPada ? 'Sudah dipakai' : hasil.kedaluwarsa ? 'Kedaluwarsa' : 'Bisa dipakai'}</span></div>
              <div><span className="badge">Voucher campaign · {L.penawaran[v.campaign.jenisPenawaran]}</span></div>
              <h2 className="h2">{v.campaign.materiJudul || v.campaign.nama}</h2>
              <div className="grid g3 small">
                <div><span className="muted">Customer</span><div><strong>{v.customer.nama}</strong> <TierBadge tier={v.customer.tier} /></div></div>
                <div><span className="muted">Brand</span><div>{v.campaign.brandTarget ? L.brand[v.campaign.brandTarget] : 'Semua brand'}</div></div>
                <div><span className="muted">Berlaku sampai</span><div>{tgl(v.berlakuSampai)}</div></div>
              </div>
              {v.dipakaiPada && <p className="small muted" style={{ margin: 0 }}>Dipakai {tglJam(v.dipakaiPada)} · diverifikasi {v.dipakaiOleh?.nama}{v.transaksiVoucher ? ` · pesanan ${v.transaksiVoucher.nomorPesanan} (Rp${angka(v.transaksiVoucher.nilai)})` : ''}</p>}
              {hasil.bisaDipakai && <form className="row wrap" style={{ gap: 10 }} onSubmit={(e) => { e.preventDefault(); pakaiVoucher(); }}>
                <input className="input mono grow" style={{ minWidth: 200 }} placeholder="Nomor pesanan (opsional)" value={nomor} onChange={(e) => setNomor(e.target.value.toUpperCase())} aria-label="Nomor pesanan" />
                <button className="btn btn-dark"><Icon name="check" size={16} />Tandai dipakai</button>
              </form>}
              {hasil.bisaDipakai && <p className="tiny muted" style={{ margin: 0 }}>Isi nomor pesanan yang sudah dicatat agar nilai penjualan campaign ikut terhitung.</p>}
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="h3" style={{ marginBottom: 6 }}>Kode terbaru</h2>
          {daftar.loading ? <Loading /> : terbaru.length ? <div className="list">{terbaru.map((x) => (
            <button key={x.key} className="item" style={{ border: 0, background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', borderTop: '1px solid var(--line)' }} onClick={() => { setKode(x.kode); cek(x.kode); }}>
              <div className="grow"><span className="mono" style={{ fontWeight: 600 }}>{x.kode}</span><div className="tiny muted">{x.jenis} · {x.nama} · {x.isi}</div></div>
              <span className={`badge ${x.ok ? 'ok' : ''}`}>{x.status}</span>
            </button>
          ))}</div> : <Empty title="Belum ada kode" />}
        </div>
      </div>
      {batal && <Confirm title="Batalkan kode?" danger yes="Batalkan kode" onClose={() => setBatal(false)} onYes={async () => { await api.post(`/kode/${p.kode}/batal`); toast('Kode dibatalkan, poin dikembalikan'); cek(p.kode); daftar.muat(); }}>{angka(p.poin)} poin akan dikembalikan ke {p.customer.nama}.</Confirm>}
    </StaffShell>
  );
}
