import { useState } from 'react';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Stat } from '../../components/ui.jsx';
import { Bars, HBars, Donut } from '../../components/Chart.jsx';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { useAuth } from '../../auth.jsx';
import { L } from '../../format.js';
import BerandaStaf, { sapaan, ringkasSapaan, namaSapa } from './BerandaStaf.jsx';

export function FilterTanggal({ q, setQ, terang }) {
  const kaca = terang ? ' kaca' : '';
  const cls = `input pill${kaca}`;
  return (
    <div className="row wrap" style={{ gap: 8 }}>
      <input type="date" className={cls} style={{ width: 'auto' }} value={q.dari} onChange={(e) => setQ({ ...q, dari: e.target.value })} aria-label="Dari tanggal" />
      <span style={{ color: terang ? '#fff' : undefined }}>–</span>
      <input type="date" className={cls} style={{ width: 'auto' }} value={q.sampai} onChange={(e) => setQ({ ...q, sampai: e.target.value })} aria-label="Sampai tanggal" />
      <select className={`select pill${kaca}`} style={{ width: 'auto' }} value={q.brand || ''} onChange={(e) => setQ({ ...q, brand: e.target.value })} aria-label="Brand"><option value="">Semua brand</option><option value="UNI_SMILES">Uni-Smiles</option><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option></select>
    </div>
  );
}
export const awalRentang = () => {
  const s = new Date(Date.now() + 7 * 3600e3);
  const d = new Date(s.getTime() - 29 * 864e5);
  return { dari: d.toISOString().slice(0, 10), sampai: s.toISOString().slice(0, 10), brand: '' };
};

export function PanelTiket({ d }) {
  return (
    <div className="stack">
      <div className="grid g4">
        <Stat label="Tiket masuk" value={d.total} sub={`${d.selesai} selesai`} />
        <Stat label="Selesai tepat waktu" value={d.persenTepatWaktu == null ? '–' : `${d.persenTepatWaktu}%`} sub="target ≤ 24 jam" accent={d.persenTepatWaktu >= 90 ? 'var(--ok)' : 'var(--ember)'} />
        <Stat label="Rata-rata penyelesaian" value={d.rataJamSelesai == null ? '–' : `${String(d.rataJamSelesai).replace('.', ',')} jam`} />
        <Stat label="Penilaian customer" value={d.rataPenilaian == null ? '–' : `${String(d.rataPenilaian).replace('.', ',')} ★`} sub={`${d.jumlahPenilaian} penilaian · ${d.tereskalasi} eskalasi`} />
      </div>
      <div className="grid g-side">
        <div className="card"><div className="row between"><h2 className="h3">Tiket masuk vs selesai</h2><div className="legend"><span style={{ '--c': '#F9D02C' }}>Masuk</span><span style={{ '--c': '#161616' }}>Selesai</span></div></div><Bars data={d.tren} /></div>
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Status</h2><Donut data={Object.entries(d.perStatus).map(([k, v]) => ({ label: L.tiket[k], nilai: v, warna: { BARU: '#F9D02C', DIPROSES: '#E2A44A', SELESAI: '#161616' }[k] }))} /></div>
      </div>
      <div className="grid g2">
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Kategori keluhan</h2><HBars data={d.perKategori.map((k) => ({ label: k.label, nilai: k.jumlah }))} /></div>
        <div className="card"><h2 className="h3" style={{ marginBottom: 12 }}>Kanal asal</h2><HBars data={Object.entries(d.perKanal).map(([k, v]) => ({ label: L.kanal[k], nilai: v }))} />
          {d.perCs.length > 0 && <><h2 className="h3" style={{ margin: '20px 0 8px' }}>Per CS</h2><div className="list">{d.perCs.map((c) => <div className="item small" key={c.nama}><span className="grow">{c.nama}</span><span>{c.selesai} selesai</span><span className="badge ok">{Math.round((c.tepat / c.selesai) * 100)}% tepat</span></div>)}</div></>}
        </div>
      </div>
    </div>
  );
}

// FR-G1: beranda dan dasbor tiket untuk CS.
export default function DashboardTiket() {
  const { user } = useAuth();
  const [q, setQ] = useState(awalRentang);
  const beranda = useApi('/dashboard/beranda');
  const { data, loading } = useApi('/dashboard/tiket', q);
  return (
    <StaffShell polos title={`${sapaan()}, ${namaSapa(user.nama)}`} desc={ringkasSapaan(beranda.data) || 'Kinerja penanganan keluhan dalam rentang tanggal terpilih.'}
      actions={<><Link to="/cs/verifikasi" className="btn btn-light"><Icon name="check" size={16} />Verifikasi kode</Link><Link to="/cs/catat" className="btn btn-dark"><Icon name="plus" size={16} />Catat tiket</Link></>}>
      {beranda.loading && !beranda.data ? <Loading /> : beranda.data && <BerandaStaf d={beranda.data} />}
      <section id="analitik" className="bs-analitik">
        <div className="row between wrap" style={{ gap: 12, marginBottom: 14 }}>
          <div><h2 className="h2">Analitik tiket</h2><p className="muted small">Kinerja penanganan keluhan pada rentang tanggal terpilih.</p></div>
          <FilterTanggal q={q} setQ={setQ} />
        </div>
        {loading && !data ? <Loading /> : data && <PanelTiket d={data} />}
      </section>
    </StaffShell>
  );
}
