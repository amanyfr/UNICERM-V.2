import { api } from '../../api.js';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, Empty, Salin, useToast } from '../../components/ui.jsx';
import { L, tgl } from '../../format.js';

const lewat = (o) => new Date(o.berlakuSampai) <= new Date();
const label = (o) => [L.penawaran[o.jenisPenawaran], o.brand ? L.brand[o.brand] : null].filter(Boolean).join(' · ');

// Penawaran dikelompokkan: voucher siap dipakai, penawaran baru, lalu riwayat.
function kelompok(list) {
  const siap = [], baru = [], riwayat = [];
  for (const o of list) {
    if (o.status === 'TERKIRIM' && !lewat(o)) baru.push(o);
    else if (o.status === 'DIKLAIM' && !lewat(o) && (o.kodeVoucher ? !o.dipakaiPada : !o.poinEkstraMasuk)) siap.push(o);
    else riwayat.push(o);
  }
  return { siap, baru, riwayat };
}

function statusRiwayat(o) {
  if (o.dipakaiPada) return ['ok', `Dipakai ${tgl(o.dipakaiPada)}`];
  if (o.poinEkstraMasuk) return ['ok', `+${o.poinEkstra} poin masuk`];
  return ['', 'Kedaluwarsa'];
}

export default function Penawaran() {
  const { data, loading, muat } = useApi('/me/penawaran');
  const toast = useToast();
  const klaim = async (o) => {
    try {
      await api.post(`/me/penawaran/${o.id}/klaim`);
      toast(o.jenisPenawaran === 'POIN_EKSTRA' ? 'Diklaim! Poin ekstra masuk di transaksi berikutnya.' : 'Diklaim! Kode vouchermu sudah siap.');
      muat();
    } catch (e) { toast(e.message, 'bad'); }
  };
  const g = loading ? null : kelompok(data.penawaran);
  return (
    <CustomerShell kicker="Untukmu" title="Penawaran">
      {loading ? <Loading /> : data.penawaran.length === 0 ? <div className="card"><Empty title="Belum ada penawaran" icon="tag">Penawaran khusus dikirim sesuai aktivitas belanjamu.</Empty></div> : (
        <div className="stack">
          {g.siap.length > 0 && <section className="stack" style={{ gap: 12 }}>
            <h2 className="h3">Siap dipakai</h2>
            <div className="grid g2">{g.siap.map((o) => (
              <div key={o.id} className="voucher">
                <div className="row between" style={{ gap: 8 }}><span className="tiny muted">{label(o)}</span><span className="tiny muted">s/d {tgl(o.berlakuSampai)}</span></div>
                <h3 className="voucher-judul">{o.judul}</h3>
                <div className="voucher-kode">
                  {o.kodeVoucher ? <>
                    <span className="mono">{o.kodeVoucher}</span>
                    <Salin teks={o.kodeVoucher} />
                  </> : <span style={{ fontWeight: 700 }}>+{o.poinEkstra} poin</span>}
                </div>
                <p className="tiny muted" style={{ margin: 0 }}>{o.kodeVoucher ? 'Tunjukkan kode ini ke CS saat memesan. Sekali pakai.' : 'Masuk otomatis di transaksi berikutnya.'}</p>
              </div>
            ))}</div>
          </section>}

          {g.baru.length > 0 && <section className="stack" style={{ gap: 12 }}>
            <h2 className="h3">Penawaran baru</h2>
            <div className="grid g2">{g.baru.map((o) => (
              <div key={o.id} className="card col" style={{ gap: 8 }}>
                <span className="tiny muted">{label(o)}{o.reaktivasi ? ' · spesial untukmu' : ''}</span>
                <h3 className="h3">{o.judul}</h3>
                <p className="small muted clamp2" style={{ margin: 0 }}>{o.isi}</p>
                <div className="row between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <span className="tiny muted">Berlaku s/d {tgl(o.berlakuSampai)}</span>
                  <button className="btn btn-dark btn-sm" onClick={() => klaim(o)}>Klaim</button>
                </div>
              </div>
            ))}</div>
          </section>}

          {g.riwayat.length > 0 && <section className="stack" style={{ gap: 12 }}>
            <h2 className="h3">Riwayat</h2>
            <div className="card" style={{ padding: '4px 20px' }}>{g.riwayat.map((o) => {
              const [cls, teks] = statusRiwayat(o);
              return (
                <div key={o.id} className="row between riwayat-row">
                  <div style={{ minWidth: 0 }}><div className="small" style={{ fontWeight: 600 }}>{o.judul}</div><div className="tiny muted">{o.kodeVoucher ? <span className="mono">{o.kodeVoucher}</span> : label(o)}</div></div>
                  <span className={`badge ${cls}`}>{teks}</span>
                </div>
              );
            })}</div>
          </section>}
        </div>
      )}
    </CustomerShell>
  );
}
