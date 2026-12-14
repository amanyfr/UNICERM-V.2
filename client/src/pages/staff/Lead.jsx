import { useState } from 'react';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Empty, Tabs, useToast } from '../../components/ui.jsx';
import { L, relatif } from '../../format.js';

// FR-B4, FR-D12
export default function Lead() {
  const [status, setStatus] = useState('');
  const { data, loading, muat } = useApi('/lead', { status });
  const toast = useToast();
  const ubah = async (l, s) => { try { await api.patch(`/lead/${l.id}`, { status: s }); toast('Status diperbarui'); muat(); } catch (e) { toast(e.message, 'bad'); } };
  return (
    <StaffShell title="Calon customer" desc="Pengunjung yang menunjukkan minat lewat Uni Bot dan meninggalkan kontak.">
      <div style={{ marginBottom: 16 }}><Tabs value={status} onChange={setStatus} items={[{ value: '', label: 'Semua' }, ...Object.entries(L.lead).map(([k, v]) => ({ value: k, label: v, n: data?.perStatus[k] || 0 }))]} /></div>
      <div className="card">
        {loading ? <Loading /> : data.lead.length === 0 ? <Empty title="Belum ada calon customer" icon="users" /> : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Nama</th><th>Kontak</th><th>Brand</th><th>Minat</th><th>Masuk</th><th>Status</th></tr></thead>
            <tbody>{data.lead.map((l) => <tr key={l.id}>
              <td style={{ fontWeight: 600 }}>{l.nama}{l.customer && <div className="tiny muted">Akun: {l.customer.nama}</div>}</td>
              <td className="small">{l.kontak}</td><td className="small">{L.brand[l.brand]}</td><td className="small" style={{ maxWidth: 280 }}>{l.minat}</td><td className="small">{relatif(l.dibuatPada)}</td>
              <td><select className="select pill" style={{ width: 'auto', minHeight: 34 }} value={l.status} onChange={(e) => ubah(l, e.target.value)} aria-label={`Status ${l.nama}`}>{Object.entries(L.lead).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            </tr>)}</tbody></table></div>
        )}
      </div>
    </StaffShell>
  );
}
