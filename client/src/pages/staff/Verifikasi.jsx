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
  const daftar = useApi('/kode');
  const cek = async (k = kode) => {
    setErr(''); setHasil(null);
    try { setHasil(await api.get(`/kode/${encodeURIComponent(k.trim().toUpperCase())}`)); } catch (e) { setErr(e.message); }
  };
  const p = hasil?.penukaran;
  return (
    <StaffShell title="Verifikasi kode" desc="Cek kode penukaran poin customer lalu tandai dipakai saat transaksi.">
      <div className="grid g-side">
        <div className="stack">
          <form className="card row wrap" style={{ gap: 10 }} onSubmit={(e) => { e.preventDefault(); cek(); }}>
            <input className="input mono grow" style={{ fontSize: 20, minHeight: 54, letterSpacing: '.08em', minWidth: 200 }} placeholder="UNI-XXXXXX" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} aria-label="Kode penukaran" autoFocus />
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
        </div>
        <div className="card">
          <h2 className="h3" style={{ marginBottom: 6 }}>Penukaran terbaru</h2>
          {daftar.loading ? <Loading /> : daftar.data.penukaran.length ? <div className="list">{daftar.data.penukaran.slice(0, 15).map((x) => (
            <button key={x.id} className="item" style={{ border: 0, background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', borderTop: '1px solid var(--line)' }} onClick={() => { setKode(x.kode); cek(x.kode); }}>
              <div className="grow"><span className="mono" style={{ fontWeight: 600 }}>{x.kode}</span><div className="tiny muted">{x.customer.nama} · {x.benefit.nama}</div></div>
              <span className={`badge ${x.status === 'AKTIF' ? 'ok' : ''}`}>{L.penukaran[x.status]}</span>
            </button>
          ))}</div> : <Empty title="Belum ada penukaran" />}
        </div>
      </div>
      {batal && <Confirm title="Batalkan kode?" danger yes="Batalkan kode" onClose={() => setBatal(false)} onYes={async () => { await api.post(`/kode/${p.kode}/batal`); toast('Kode dibatalkan, poin dikembalikan'); cek(p.kode); daftar.muat(); }}>{angka(p.poin)} poin akan dikembalikan ke {p.customer.nama}.</Confirm>}
    </StaffShell>
  );
}
