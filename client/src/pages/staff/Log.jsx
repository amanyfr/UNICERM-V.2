import { useState } from 'react';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Modal, Empty } from '../../components/ui.jsx';
import { tglJam } from '../../format.js';

// NFR-12
export default function Log() {
  const [q, setQ] = useState({ pelaku: '', cari: '', halaman: 1 });
  const [cari, setCari] = useState('');
  const [detail, setDetail] = useState(null);
  const { data, loading } = useApi('/log', q);
  return (
    <StaffShell title="Log aktivitas" desc="Jejak perubahan data oleh staf, customer, dan sistem.">
      <div className="card">
        <div className="row wrap between" style={{ gap: 10, marginBottom: 12 }}>
          <select className="select pill" style={{ width: 'auto' }} value={q.pelaku} onChange={(e) => setQ({ ...q, pelaku: e.target.value, halaman: 1 })} aria-label="Pelaku"><option value="">Semua pelaku</option><option value="USER">Staf</option><option value="CUSTOMER">Customer</option><option value="SISTEM">Sistem</option></select>
          <form onSubmit={(e) => { e.preventDefault(); setQ({ ...q, cari, halaman: 1 }); }}><input className="input pill" style={{ width: 260 }} placeholder="Cari aksi, nama, atau ID" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari log" /></form>
        </div>
        {loading && !data ? <Loading /> : data.log.length === 0 ? <Empty title="Belum ada log" /> : <>
          <div className="table-wrap"><table className="table"><thead><tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Objek</th><th /></tr></thead>
            <tbody>{data.log.map((l) => <tr key={l.id}><td className="small" style={{ whiteSpace: 'nowrap' }}>{tglJam(l.waktu)}</td><td><span className={`badge ${l.pelakuTipe === 'SISTEM' ? '' : l.pelakuTipe === 'USER' ? 'dark' : 'info'}`}>{l.pelakuNama || l.pelakuTipe}</span></td><td>{l.aksi}</td><td className="small">{l.objek}{l.objekId ? <span className="mono muted"> #{l.objekId}</span> : ''}</td><td>{l.detail && <button className="btn btn-ghost btn-sm" onClick={() => setDetail(l)}>Detail</button>}</td></tr>)}</tbody></table></div>
          <div className="row between" style={{ marginTop: 12 }}><span className="small muted">{data.total} entri · halaman {data.halaman}/{data.jumlahHalaman}</span><div className="row"><button className="btn btn-light btn-sm" disabled={q.halaman <= 1} onClick={() => setQ({ ...q, halaman: q.halaman - 1 })}>Sebelumnya</button><button className="btn btn-light btn-sm" disabled={q.halaman >= data.jumlahHalaman} onClick={() => setQ({ ...q, halaman: q.halaman + 1 })}>Berikutnya</button></div></div>
        </>}
      </div>
      {detail && <Modal title={detail.aksi} onClose={() => setDetail(null)} wide><pre className="mono small" style={{ whiteSpace: 'pre-wrap', background: 'rgba(34,34,34,.05)', padding: 14, borderRadius: 14, margin: 0 }}>{JSON.stringify(detail.detail, null, 2)}</pre></Modal>}
    </StaffShell>
  );
}
