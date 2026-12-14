import { useState } from 'react';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Empty, Modal, Field, Confirm, Tabs, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { L, tgl } from '../../format.js';

// FR-B8: basis pengetahuan Uni Bot.
export default function Pengetahuan() {
  const [brand, setBrand] = useState('UNI_GIFT_STUDIO');
  const [cari, setCari] = useState('');
  const { data, loading, muat } = useApi('/pengetahuan', { brand });
  const toast = useToast();
  const [edit, setEdit] = useState(null);
  const [hapus, setHapus] = useState(null);
  const list = data?.entri.filter((e) => !cari || (e.pertanyaan + e.jawaban + e.kategori).toLowerCase().includes(cari.toLowerCase())) || [];
  const simpan = async () => {
    try { if (edit.id) await api.put(`/pengetahuan/${edit.id}`, edit); else await api.post('/pengetahuan', edit); toast('Tersimpan. Uni Bot langsung memakai jawaban ini.'); setEdit(null); muat(); } catch (e) { toast(e.message, 'bad'); }
  };
  return (
    <StaffShell title="Basis pengetahuan" desc="Uni Bot hanya menjawab berdasarkan entri aktif di sini. Kategori berisi kata “kebijakan” dipakai untuk solusi keluhan." actions={<button className="btn btn-white" onClick={() => setEdit({ brand, kategori: '', pertanyaan: '', jawaban: '', aktif: true })}><Icon name="plus" size={16} />Tambah entri</button>}>
      <div className="row wrap between" style={{ marginBottom: 16, gap: 10 }}>
        <Tabs value={brand} onChange={setBrand} items={[{ value: 'UNI_GIFT_STUDIO', label: 'Uni Gift Studio' }, { value: 'UNI_SMILES', label: 'Uni-Smiles' }]} />
        <input className="input pill" style={{ width: 260 }} placeholder="Cari pertanyaan atau jawaban" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari entri" />
      </div>
      {loading ? <Loading /> : list.length === 0 ? <div className="card"><Empty title="Belum ada entri" icon="book" /></div> : (
        <div className="grid g2">{list.map((e) => (
          <div key={e.id} className="card col" style={{ gap: 8, opacity: e.aktif ? 1 : .55 }}>
            <div className="row between"><span className="badge">{e.kategori}</span>{!e.aktif && <span className="badge">Nonaktif</span>}</div>
            <h3 className="h3">{e.pertanyaan}</h3>
            <p className="small muted" style={{ margin: 0, flex: 1 }}>{e.jawaban}</p>
            <div className="row between"><span className="tiny muted">Diperbarui {tgl(e.diperbaruiPada)}</span><div className="row" style={{ gap: 4 }}><button className="btn btn-ghost btn-sm" onClick={() => setEdit({ ...e })}><Icon name="edit" size={14} />Ubah</button><button className="btn btn-ghost btn-sm" aria-label="Hapus" onClick={() => setHapus(e)}><Icon name="trash" size={14} /></button></div></div>
          </div>
        ))}</div>
      )}
      {edit && <Modal title={edit.id ? 'Ubah entri' : 'Tambah entri'} onClose={() => setEdit(null)} wide footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Batal</button><button className="btn btn-dark" onClick={simpan}>Simpan</button></>}>
        <div className="col" style={{ gap: 14 }}>
          <div className="grid g2">
            <Field label="Brand"><select className="select" value={edit.brand} onChange={(e) => setEdit({ ...edit, brand: e.target.value })}>{['UNI_GIFT_STUDIO', 'UNI_SMILES'].map((k) => <option key={k} value={k}>{L.brand[k]}</option>)}</select></Field>
            <Field label="Kategori" hint="mis. Paket, Pengiriman, Kebijakan komplain"><input className="input" value={edit.kategori} onChange={(e) => setEdit({ ...edit, kategori: e.target.value })} /></Field>
          </div>
          <Field label="Pertanyaan"><input className="input" value={edit.pertanyaan} onChange={(e) => setEdit({ ...edit, pertanyaan: e.target.value })} /></Field>
          <Field label="Jawaban"><textarea className="textarea" rows={5} value={edit.jawaban} onChange={(e) => setEdit({ ...edit, jawaban: e.target.value })} /></Field>
          <label className="check"><input type="checkbox" checked={edit.aktif} onChange={(e) => setEdit({ ...edit, aktif: e.target.checked })} />Aktif dipakai Uni Bot</label>
        </div>
      </Modal>}
      {hapus && <Confirm title="Hapus entri?" danger yes="Hapus" onClose={() => setHapus(null)} onYes={async () => { await api.del(`/pengetahuan/${hapus.id}`); toast('Entri dihapus'); muat(); }}>“{hapus.pertanyaan}” tidak akan dipakai Uni Bot lagi.</Confirm>}
    </StaffShell>
  );
}
