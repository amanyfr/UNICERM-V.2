import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Empty, Prioritas, StatusTiket, Stat, Tabs } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { L, sisaWaktu, tglJam } from '../../format.js';

// FR-C3, FR-C4: antrean tiket urut prioritas lalu sisa waktu.
export default function TiketList() {
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  const nav = useNavigate();
  const base = admin ? '/admin/tiket' : '/cs/tiket';
  const [sp] = useSearchParams();
  const awal = sp.get('cari') || '';
  const [q, setQ] = useState({ status: 'aktif', prioritas: sp.get('prioritas') || '', kategori: '', brand: '', eskalasi: sp.has('eskalasi') ? sp.get('eskalasi') : awal ? '' : admin ? '1' : '', saya: sp.get('saya') || '', cari: awal });
  const [cari, setCari] = useState(awal);
  const { data, loading, error, muat } = useApi('/tiket', q);
  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value });
  const r = data?.ringkas;
  return (
    <StaffShell title={admin ? 'Tiket' : 'Antrean tiket'} desc={admin ? 'Pantau tiket tereskalasi dan tutup yang butuh keputusan Admin.' : 'Tiket diurutkan dari prioritas tertinggi lalu sisa waktu tersingkat.'}
      actions={!admin && <Link to="/cs/catat" className="btn btn-white"><Icon name="plus" size={16} />Catat tiket</Link>}>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Stat label="Tiket aktif" value={r?.aktif ?? '–'} />
        <Stat label="Belum diambil" value={r?.baru ?? '–'} />
        <Stat label="Prioritas tinggi" value={r?.tinggi ?? '–'} accent="var(--bad)" />
        <Stat label="Tereskalasi" value={r?.tereskalasi ?? '–'} sub={`${r?.mendekati ?? 0} tiket < 6 jam`} accent="var(--ember)" />
      </div>
      <div className="card">
        <div className="row wrap between" style={{ gap: 10, marginBottom: 14 }}>
          <Tabs value={q.status} onChange={(v) => setQ({ ...q, status: v })} items={[{ value: 'aktif', label: 'Aktif' }, { value: 'BARU', label: 'Baru' }, { value: 'DIPROSES', label: 'Diproses' }, { value: 'SELESAI', label: 'Selesai' }, { value: '', label: 'Semua' }]} />
          <form className="row" onSubmit={(e) => { e.preventDefault(); setQ({ ...q, cari }); }}><input className="input pill" placeholder="Cari nomor, judul, nama…" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari tiket" style={{ width: 240 }} /><button className="btn btn-dark btn-sm" aria-label="Cari"><Icon name="search" size={15} /></button></form>
        </div>
        <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}>
          <select className="select pill" style={{ width: 'auto' }} value={q.prioritas} onChange={set('prioritas')} aria-label="Prioritas"><option value="">Semua prioritas</option>{Object.entries(L.prioritas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="select pill" style={{ width: 'auto' }} value={q.kategori} onChange={set('kategori')} aria-label="Kategori"><option value="">Semua kategori</option>{Object.entries(L.kategori).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="select pill" style={{ width: 'auto' }} value={q.brand} onChange={set('brand')} aria-label="Brand"><option value="">Semua brand</option><option value="UNI_SMILES">Uni-Smiles</option><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option></select>
          <label className="check" style={{ alignItems: 'center' }}><input type="checkbox" checked={q.eskalasi === '1'} onChange={(e) => setQ({ ...q, eskalasi: e.target.checked ? '1' : '' })} />Tereskalasi saja</label>
          {!admin && <label className="check" style={{ alignItems: 'center' }}><input type="checkbox" checked={q.saya === '1'} onChange={(e) => setQ({ ...q, saya: e.target.checked ? '1' : '' })} />Tiket saya</label>}
        </div>
        {loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={muat} /> : data.tiket.length === 0 ? <Empty title="Tidak ada tiket" icon="check">Coba ubah filter.</Empty> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Tiket</th><th>Customer</th><th>Kategori</th><th>Prioritas</th><th>Status</th><th>Sisa waktu</th><th>Penangan</th></tr></thead>
            <tbody>{data.tiket.map((t) => {
              const s = t.status === 'SELESAI' ? null : sisaWaktu(t.batasWaktu);
              return (
                <tr key={t.id} className="click" onClick={() => nav(`${base}/${t.id}`)}>
                  <td><Link to={`${base}/${t.id}`} style={{ textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}><span className="mono small muted">{t.nomorTiket}</span><div style={{ fontWeight: 600 }}>{t.judul}</div></Link><span className="tiny muted">{L.kanal[t.kanalAsal]} · {L.brand[t.brand]}</span></td>
                  <td>{t.namaKontak}<div className="tiny muted">{t.kontak}</div></td>
                  <td className="small">{L.kategori[t.kategori]}</td>
                  <td><Prioritas p={t.prioritas} /></td>
                  <td><div className="row" style={{ gap: 4, flexWrap: 'wrap' }}><StatusTiket status={t.status} />{t.tereskalasi && <span className="badge bad">Eskalasi</span>}{t.terlambat && <span className="badge">Terlambat</span>}</div></td>
                  <td className="small" style={{ color: s?.kritis ? 'var(--bad)' : undefined, fontWeight: s?.kritis ? 600 : 400, whiteSpace: 'nowrap' }}>{s ? s.teks : tglJam(t.ditutupPada)}</td>
                  <td className="small">{t.penangan?.nama || <span className="muted">—</span>}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </div>
    </StaffShell>
  );
}
