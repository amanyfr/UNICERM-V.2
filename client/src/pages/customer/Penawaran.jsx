import { api } from '../../api.js';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, Empty, Salin, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { L, tgl } from '../../format.js';

export default function Penawaran() {
  const { data, loading, muat } = useApi('/me/penawaran');
  const toast = useToast();
  const klaim = async (o) => { try { await api.post(`/me/penawaran/${o.id}/klaim`); toast(o.jenisPenawaran === 'POIN_EKSTRA' ? 'Diklaim! Poin ekstra masuk di transaksi berikutnya.' : 'Penawaran diklaim'); muat(); } catch (e) { toast(e.message, 'bad'); } };
  const aktif = (o) => o.status === 'TERKIRIM' && new Date(o.berlakuSampai) > new Date();
  return (
    <CustomerShell kicker="Untukmu" title="Penawaran">
      {loading ? <Loading /> : data.penawaran.length === 0 ? <div className="card"><Empty title="Belum ada penawaran" icon="tag">Penawaran khusus dikirim sesuai aktivitas belanjamu.</Empty></div> : (
        <div className="grid g2">{data.penawaran.map((o) => (
          <div key={o.id} className="card col" style={{ gap: 10, background: aktif(o) ? 'linear-gradient(135deg, rgba(255,246,214,.95), rgba(251,227,184,.9))' : undefined, opacity: o.status === 'KEDALUWARSA' ? .6 : 1 }}>
            <div className="row between"><span className="badge dark">{L.penawaran[o.jenisPenawaran]}</span><span className="tiny muted">{o.brand ? L.brand[o.brand] : 'Semua brand'}{o.reaktivasi ? ' · spesial untukmu' : ''}</span></div>
            <h2 className="h2">{o.judul}</h2>
            <p className="muted" style={{ margin: 0 }}>{o.isi}</p>
            <div className="row between wrap" style={{ marginTop: 'auto', paddingTop: 8 }}>
              <span className="small muted"><Icon name="clock" size={14} style={{ verticalAlign: -2 }} /> {o.status === 'KEDALUWARSA' ? 'Kedaluwarsa' : `Berlaku sampai ${tgl(o.berlakuSampai)}`}</span>
              {aktif(o) && <button className="btn btn-dark btn-sm" onClick={() => klaim(o)}>Klaim penawaran</button>}
              {o.status === 'DIKLAIM' && (o.kodeVoucher ? <span className="row" style={{ gap: 8 }}><span className="mono" style={{ fontWeight: 700, fontSize: 18 }}>{o.kodeVoucher}</span><Salin teks={o.kodeVoucher} /></span>
                : o.jenisPenawaran === 'POIN_EKSTRA' ? <span className={`badge ${o.poinEkstraMasuk ? 'ok' : 'warn'}`}>{o.poinEkstraMasuk ? `+${o.poinEkstra} poin masuk` : `+${o.poinEkstra} poin di transaksi berikutnya`}</span> : <span className="badge ok">Diklaim · tunjukkan ke CS</span>)}
            </div>
          </div>
        ))}</div>
      )}
    </CustomerShell>
  );
}
