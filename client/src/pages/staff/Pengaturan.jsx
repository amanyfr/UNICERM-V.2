import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { tglJam } from '../../format.js';

const GRUP = [['Tiket', ['BR-01', 'BR-02']], ['Segmentasi', ['BR-03', 'BR-05', 'BR-06', 'BR-07']], ['Poin & tier', ['BR-09', 'BR-10', 'BR-15', 'BR-16', 'BR-17', 'BR-21', 'BR-22']], ['Campaign & reaktivasi', ['BR-08', 'BR-24', 'BR-25', 'BR-26']], ['Uni Bot & akun', ['BR-27', 'BR-30']]];
const SUB = { SILVER: 'Silver', GOLD: 'Gold', BRONZE: 'Bronze', karakter: 'Karakter/pesan', pesanPerSesi: 'Pesan/sesi', pesanPer10Menit: 'Pesan/10 menit', sesiMenit: 'Tutup sesi (menit)' };

function Baris({ p, onSaved }) {
  const toast = useToast();
  const [v, setV] = useState(p.nilai);
  useEffect(() => setV(p.nilai), [p.nilai]);
  const ubah = JSON.stringify(v) !== JSON.stringify(p.nilai);
  const simpan = async () => { try { await api.put(`/pengaturan/${p.kunci}`, { nilai: v }); toast(`${p.kunci} disimpan`); onSaved(); } catch (e) { toast(e.message, 'bad'); } };
  return (
    <div className="item" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <div className="grow" style={{ minWidth: 220 }}><span className="badge dark mono" style={{ height: 20, marginRight: 8 }}>{p.kunci}</span><span className="small">{p.keterangan}</span>{p.diperbaruiPada && <div className="tiny muted">Diubah {tglJam(p.diperbaruiPada)}</div>}</div>
      <div className="row wrap" style={{ gap: 6 }}>
        {typeof p.nilai === 'number' ? <label className="row" style={{ gap: 6 }}><input className="input" type="number" step="any" style={{ width: 110, minHeight: 38 }} value={v} min={p.min} max={p.max} onChange={(e) => setV(e.target.value === '' ? '' : Number(e.target.value))} aria-label={p.kunci} /><span className="tiny muted">{p.tipe}</span></label>
          : Object.keys(p.nilai).map((k) => <label key={k} className="col" style={{ gap: 2 }}><span className="tiny muted">{SUB[k] || k}</span><input className="input" type="number" step="any" style={{ width: 100, minHeight: 38 }} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} aria-label={`${p.kunci} ${k}`} /></label>)}
        <button className="btn btn-dark btn-sm" disabled={!ubah} onClick={simpan}>Simpan</button>
        {ubah && <button className="btn btn-ghost btn-sm" onClick={() => setV(p.nilai)}>Batal</button>}
      </div>
    </div>
  );
}

// FR-G5
export default function Pengaturan() {
  const { data, loading, muat } = useApi('/pengaturan');
  const jobs = useApi('/jobs');
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const run = async (n) => { setBusy(n); try { const r = await api.post(`/jobs/${n}`); toast(`Job ${n} selesai: ${Object.entries(r.hasil).map(([k, v]) => `${k} ${v}`).join(', ')}`); jobs.muat(); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(''); } };
  const map = Object.fromEntries((data?.pengaturan || []).map((p) => [p.kunci, p]));
  const terakhir = Object.fromEntries((jobs.data?.jobs || []).map((j) => [j.kunci, j.terakhir]));
  return (
    <StaffShell title="Pengaturan" desc="Nilai aturan bisnis. Perubahan berlaku untuk proses berikutnya dan dicatat di log aktivitas.">
      {loading ? <Loading /> : <div className="grid g-side">
        <div className="stack">{GRUP.map(([g, keys]) => <div className="card" key={g}><h2 className="h3" style={{ marginBottom: 4 }}>{g}</h2><div className="list">{keys.filter((k) => map[k]).map((k) => <Baris key={k} p={map[k]} onSaved={muat} />)}</div></div>)}</div>
        <div className="card col" style={{ gap: 12, alignSelf: 'start' }}>
          <h2 className="h3">Proses terjadwal</h2>
          {[['eskalasi', 'Eskalasi tiket & kirim penawaran tertunda', 'tiap 10 menit'], ['harian', 'Segmen, tier, kode & klaim kedaluwarsa', '00.30 WIB'], ['reaktivasi', 'Reaktivasi & pengingat 14 hari', '09.00 WIB']].map(([n, l, w]) => (
            <div key={n} className="row between" style={{ gap: 10 }}><div><strong className="small">{l}</strong><div className="tiny muted">{w} · terakhir {tglJam(terakhir[n])}</div></div><button className="btn btn-light btn-sm" disabled={!!busy} onClick={() => run(n)}><Icon name="refresh" size={14} />{busy === n ? '…' : 'Jalankan'}</button></div>
          ))}
        </div>
      </div>}
    </StaffShell>
  );
}
