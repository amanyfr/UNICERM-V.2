import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Stat, Tabs } from '../../components/ui.jsx';
import { HBars, Donut } from '../../components/Chart.jsx';
import Icon from '../../components/Icon.jsx';
import { useAuth } from '../../auth.jsx';
import { angka, L, rupiah } from '../../format.js';
import { FilterTanggal, PanelTiket, awalRentang } from './DashboardTiket.jsx';
import BerandaStaf, { sapaan, ringkasSapaan, namaSapa } from './BerandaStaf.jsx';

const WSEG = { PROSPEK: '#B9AF9F', BARU: '#F9D02C', LOYAL: '#E2A44A', REGULER: '#7FA37F', BERISIKO: '#E2723A', TIDAK_AKTIF: '#161616' };

function PanelCustomer({ q }) {
  const { data: d, loading } = useApi('/dashboard/customer', q);
  if (loading && !d) return <Loading />;
  return (
    <div className="stack">
      <div className="grid g4">
        <Stat label="Total customer" value={angka(d.total)} sub={`+${d.baru} pada periode ini`} />
        <Stat label="Nilai transaksi" value={rupiah(d.transaksi.nilai)} sub={`${d.transaksi.jumlah} transaksi`} />
        <Stat label="Transaksi terhubung akun" value={d.transaksi.jumlah ? `${Math.round((d.transaksi.terhubung / d.transaksi.jumlah) * 100)}%` : '–'} sub={`${d.transaksi.terhubung} dari ${d.transaksi.jumlah}`} />
        <Stat label="Calon customer baru" value={d.lead.BARU || 0} sub={`${d.lead.MENJADI_CUSTOMER || 0} sudah menjadi customer`} />
      </div>
      <div className="grid g3">
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Segmen</h2><Donut data={Object.keys(WSEG).map((k) => ({ label: L.segmen[k], nilai: d.perSegmen[k] || 0, warna: WSEG[k] }))} /></div>
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Tier</h2><Donut data={['BRONZE', 'SILVER', 'GOLD'].map((k) => ({ label: L.tier[k], nilai: d.perTier[k] || 0, warna: { BRONZE: '#D79C6A', SILVER: '#B9B9B9', GOLD: '#F9D02C' }[k] }))} /></div>
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Transaksi per kanal</h2><HBars data={d.perKanal.map((k) => ({ label: L.kanal[k.kanal], nilai: k.jumlah }))} /><p className="tiny muted" style={{ marginTop: 12 }}>{d.perKanal.map((k) => `${L.kanal[k.kanal]} ${rupiah(k.nilai)}`).join(' · ')}</p></div>
      </div>
    </div>
  );
}
function PanelCampaign({ q }) {
  const { data: d, loading } = useApi('/dashboard/campaign', q);
  if (loading && !d) return <Loading />;
  const u = d.uniBot;
  return (
    <div className="stack">
      <div className="grid g4">
        <Stat label="Sesi Uni Bot" value={u.sesi} sub={`${u.perJenis.PERTANYAAN || 0} pertanyaan · ${u.perJenis.KELUHAN || 0} keluhan`} />
        <Stat label="Keluhan selesai oleh AI" value={u.persenSelesaiAi == null ? '–' : `${u.persenSelesaiAi}%`} sub="tanpa perlu tiket" accent="var(--ok)" />
        <Stat label="Diteruskan jadi tiket" value={u.perHasil.TIKET || 0} />
        <Stat label="Umpan balik" value={`${u.umpanBalik.SUKA || 0} 👍`} sub={`${u.umpanBalik.TIDAK_SUKA || 0} kurang membantu`} />
      </div>
      <div className="card">
        <div className="row between" style={{ marginBottom: 8 }}><h2 className="h3">Kinerja campaign</h2><Link to="/admin/campaign" className="btn btn-ghost btn-sm">Kelola<Icon name="arrow" size={14} /></Link></div>
        <div className="table-wrap"><table className="table"><thead><tr><th>Campaign</th><th>Jenis</th><th style={{ textAlign: 'right' }}>Terkirim</th><th style={{ textAlign: 'right' }}>Diklaim</th><th style={{ textAlign: 'right' }}>Kembali bertransaksi</th></tr></thead>
          <tbody>{d.campaign.map((c) => <tr key={c.id}><td><Link to={`/admin/campaign/${c.id}`} style={{ fontWeight: 600, textDecoration: 'none' }}>{c.nama}</Link></td><td><span className="badge">{c.jenis === 'REAKTIVASI' ? 'Reaktivasi' : L.penawaran[c.jenisPenawaran]}</span></td><td style={{ textAlign: 'right' }}>{c.terkirim}</td><td style={{ textAlign: 'right' }}>{c.diklaim} <span className="tiny muted">{c.terkirim ? Math.round((c.diklaim / c.terkirim) * 100) : 0}%</span></td><td style={{ textAlign: 'right' }}>{c.kembaliAktif} <span className="tiny muted">{c.penerima ? Math.round((c.kembaliAktif / c.penerima) * 100) : 0}%</span></td></tr>)}</tbody></table></div>
      </div>
    </div>
  );
}

// FR-G1–G3: beranda dan ringkasan Admin.
export default function Ringkasan() {
  const { user } = useAuth();
  const [tab, setTab] = useState('tiket');
  const [q, setQ] = useState(awalRentang);
  const beranda = useApi('/dashboard/beranda');
  const tiket = useApi(tab === 'tiket' ? '/dashboard/tiket' : null, q);
  return (
    <StaffShell polos title={`${sapaan()}, ${namaSapa(user.nama)}`} desc={ringkasSapaan(beranda.data) || 'Ringkasan layanan, customer, dan campaign Uni-Smiles dan Uni Gift Studio.'}
      actions={<><Link to="/admin/campaign" className="btn btn-light"><Icon name="mega" size={16} />Buat campaign</Link><Link to="/admin/tiket" className="btn btn-dark"><Icon name="ticket" size={16} />Lihat tiket</Link></>}>
      {beranda.loading && !beranda.data ? <Loading /> : beranda.data && <BerandaStaf d={beranda.data} admin />}
      <section id="analitik" className="bs-analitik">
        <div className="row between wrap" style={{ gap: 12, marginBottom: 14 }}>
          <div><h2 className="h2">Analitik</h2><p className="muted small">Kinerja layanan, customer, dan campaign pada rentang tanggal terpilih.</p></div>
          <FilterTanggal q={q} setQ={setQ} />
        </div>
        <div style={{ marginBottom: 16 }}><Tabs value={tab} onChange={setTab} items={[{ value: 'tiket', label: 'Tiket' }, { value: 'customer', label: 'Customer & transaksi' }, { value: 'campaign', label: 'Campaign & Uni Bot' }]} /></div>
        {tab === 'tiket' && (tiket.loading && !tiket.data ? <Loading /> : tiket.data && <PanelTiket d={tiket.data} />)}
        {tab === 'customer' && <PanelCustomer q={q} />}
        {tab === 'campaign' && <PanelCampaign q={q} />}
      </section>
    </StaffShell>
  );
}
