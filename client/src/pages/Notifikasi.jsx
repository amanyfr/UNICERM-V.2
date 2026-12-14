import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { CustomerShell, StaffShell } from '../components/Shells.jsx';
import { useApi, Loading, Empty } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { relatif } from '../format.js';

const IKON = { tiket: 'ticket', poin: 'star', tier: 'sparkle', penawaran: 'tag', klaim: 'bag', eskalasi: 'alert', akun: 'user' };
// FR-G6, FR-G7
export default function Notifikasi({ staf }) {
  const { data, loading, muat } = useApi('/notifikasi');
  const bacaSemua = async () => { await api.post('/notifikasi/baca-semua'); muat(); };
  const isi = loading ? <Loading /> : (
    <div className="card">
      {data.notifikasi.length === 0 ? <Empty title="Belum ada notifikasi" icon="bell" /> : <div className="list">{data.notifikasi.map((n) => (
        <Link key={n.id} to={n.tautan || '#'} className="item" style={{ alignItems: 'flex-start' }} onClick={() => !n.dibacaPada && api.post(`/notifikasi/${n.id}/baca`)}>
          <span className="icon-btn" style={{ width: 38, height: 38, border: 0, background: n.dibacaPada ? 'rgba(34,34,34,.05)' : 'var(--warn-bg)' }}><Icon name={IKON[n.jenis] || 'bell'} size={16} /></span>
          <div className="grow"><div style={{ fontWeight: n.dibacaPada ? 500 : 700 }}>{n.judul}</div><div className="small muted">{n.isi}</div><div className="tiny muted" style={{ marginTop: 2 }}>{relatif(n.dibuatPada)}</div></div>
          {!n.dibacaPada && <span style={{ width: 9, height: 9, borderRadius: 9, background: 'var(--ember)', marginTop: 6 }} aria-label="Belum dibaca" />}
        </Link>
      ))}</div>}
    </div>
  );
  const tombol = data?.belumDibaca > 0 && <button className={`btn ${staf ? 'btn-white' : 'btn-light'}`} onClick={bacaSemua}><Icon name="check" size={16} />Tandai semua dibaca</button>;
  if (staf) return <StaffShell title="Notifikasi" desc={`${data?.belumDibaca ?? 0} belum dibaca`} actions={tombol}>{isi}</StaffShell>;
  return <CustomerShell kicker={`${data?.belumDibaca ?? 0} belum dibaca`} title="Notifikasi" actions={tombol}>{isi}</CustomerShell>;
}
