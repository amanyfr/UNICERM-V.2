import { useState } from 'react';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Modal, Field, TierBadge, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, L } from '../../format.js';

const KOSONG = { nama: '', deskripsi: '', brand: 'UNI_GIFT_STUDIO', poinDibutuhkan: 100, khususTier: '', kuotaPerCustomer: '', periodeKuota: 'TIDAK_ADA', status: 'AKTIF' };
// FR-E3
export default function Benefit() {
  const { data, loading, muat } = useApi('/benefit');
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  return (
    <StaffShell title="Benefit" desc="Katalog benefit yang bisa ditukar customer dengan poin." actions={<button className="btn btn-white" onClick={() => setEdit({ ...KOSONG })}><Icon name="plus" size={16} />Tambah benefit</button>}>
      {loading ? <Loading /> : (
        <div className="card"><div className="table-wrap"><table className="table">
          <thead><tr><th>Benefit</th><th>Brand</th><th style={{ textAlign: 'right' }}>Poin</th><th>Syarat</th><th style={{ textAlign: 'right' }}>Ditukar</th><th>Status</th><th /></tr></thead>
          <tbody>{data.benefit.map((b) => <tr key={b.id} style={{ opacity: b.status === 'AKTIF' ? 1 : .55 }}>
            <td><strong>{b.nama}</strong><div className="tiny muted">{b.deskripsi}</div></td>
            <td className="small">{L.brand[b.brand]}</td>
            <td style={{ textAlign: 'right', fontWeight: 600 }}>{angka(b.poinDibutuhkan)}</td>
            <td className="small">{b.khususTier ? <TierBadge tier={b.khususTier} /> : 'Semua tier'}{b.kuotaPerCustomer ? <div className="tiny muted">Kuota {b.kuotaPerCustomer}×{b.periodeKuota === 'TAHUNAN' ? '/tahun' : ''}</div> : null}</td>
            <td style={{ textAlign: 'right' }}>{b._count.penukaran}</td>
            <td><span className={`badge ${b.status === 'AKTIF' ? 'ok' : ''}`}>{b.status === 'AKTIF' ? 'Aktif' : 'Nonaktif'}</span></td>
            <td><button className="btn btn-ghost btn-sm" onClick={() => setEdit({ ...b, khususTier: b.khususTier || '', kuotaPerCustomer: b.kuotaPerCustomer || '' })}><Icon name="edit" size={14} />Ubah</button></td>
          </tr>)}</tbody>
        </table></div></div>
      )}
      {edit && <Modal title={edit.id ? 'Ubah benefit' : 'Tambah benefit'} onClose={() => setEdit(null)} footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Batal</button><button className="btn btn-dark" onClick={async () => { try { if (edit.id) await api.put(`/benefit/${edit.id}`, edit); else await api.post('/benefit', edit); toast('Benefit tersimpan'); setEdit(null); muat(); } catch (e) { toast(e.message, 'bad'); } }}>Simpan</button></>}>
        <div className="col" style={{ gap: 14 }}>
          <Field label="Nama"><input className="input" value={edit.nama} onChange={set('nama')} /></Field>
          <Field label="Deskripsi"><textarea className="textarea" rows={2} value={edit.deskripsi || ''} onChange={set('deskripsi')} /></Field>
          <div className="grid g2">
            <Field label="Brand"><select className="select" value={edit.brand} onChange={set('brand')}>{['UNI_GIFT_STUDIO', 'UNI_SMILES', 'SEMUA'].map((k) => <option key={k} value={k}>{L.brand[k]}</option>)}</select></Field>
            <Field label="Poin dibutuhkan"><input className="input" type="number" min={1} value={edit.poinDibutuhkan} onChange={set('poinDibutuhkan')} /></Field>
            <Field label="Khusus tier"><select className="select" value={edit.khususTier} onChange={set('khususTier')}><option value="">Semua tier</option><option value="SILVER">Silver ke atas</option><option value="GOLD">Gold</option></select></Field>
            <Field label="Kuota per customer" hint="kosong = tanpa batas"><input className="input" type="number" min={1} value={edit.kuotaPerCustomer} onChange={set('kuotaPerCustomer')} /></Field>
            <Field label="Periode kuota"><select className="select" value={edit.periodeKuota} onChange={set('periodeKuota')} disabled={!edit.kuotaPerCustomer}><option value="TIDAK_ADA">Selamanya</option><option value="TAHUNAN">Per tahun</option></select></Field>
            <Field label="Status"><select className="select" value={edit.status} onChange={set('status')}><option value="AKTIF">Aktif</option><option value="NONAKTIF">Nonaktif</option></select></Field>
          </div>
        </div>
      </Modal>}
    </StaffShell>
  );
}
