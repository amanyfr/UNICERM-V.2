import { useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Modal, Field, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { inisial, tglJam } from '../../format.js';

// FR-G4
export default function Akun() {
  const { user } = useAuth();
  const { data, loading, muat } = useApi('/akun');
  const toast = useToast();
  const [baru, setBaru] = useState(null);
  const [reset, setReset] = useState(null);
  const ubah = async (a, body, msg) => { try { await api.patch(`/akun/${a.id}`, body); toast(msg); muat(); } catch (e) { toast(e.message, 'bad'); } };
  return (
    <StaffShell title="Akun internal" desc="Kelola akun Customer Service dan Admin." actions={<button className="btn btn-white" onClick={() => setBaru({ nama: '', username: '', email: '', role: 'CS', password: '' })}><Icon name="plus" size={16} />Tambah akun</button>}>
      {loading ? <Loading /> : <div className="card"><div className="table-wrap"><table className="table">
        <thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th>Login terakhir</th><th /></tr></thead>
        <tbody>{data.akun.map((a) => <tr key={a.id} style={{ opacity: a.status === 'AKTIF' ? 1 : .55 }}>
          <td><div className="row"><span className="avatar y" style={{ width: 34, height: 34, fontSize: 12 }}>{inisial(a.nama)}</span><div><strong>{a.nama}</strong>{a.id === user.id && <span className="badge" style={{ marginLeft: 6, height: 20 }}>Anda</span>}<div className="tiny muted">@{a.username}</div></div></div></td>
          <td className="small">{a.email}</td>
          <td><select className="select pill" style={{ width: 'auto', minHeight: 34 }} value={a.role} disabled={a.id === user.id} onChange={(e) => ubah(a, { role: e.target.value }, 'Peran diperbarui')} aria-label={`Peran ${a.nama}`}><option value="CS">Customer Service</option><option value="ADMIN">Admin</option></select></td>
          <td><span className={`badge ${a.status === 'AKTIF' ? 'ok' : ''}`}>{a.status === 'AKTIF' ? 'Aktif' : 'Nonaktif'}</span></td>
          <td className="small">{tglJam(a.loginTerakhir)}</td>
          <td><div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setReset({ ...a, password: '' })}>Reset password</button>
            {a.id !== user.id && <button className="btn btn-ghost btn-sm" onClick={() => ubah(a, { status: a.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF' }, a.status === 'AKTIF' ? 'Akun dinonaktifkan' : 'Akun diaktifkan')}>{a.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div></div>}
      {baru && <Modal title="Tambah akun" onClose={() => setBaru(null)} footer={<><button className="btn btn-ghost" onClick={() => setBaru(null)}>Batal</button><button className="btn btn-dark" onClick={async () => { try { await api.post('/akun', baru); toast('Akun dibuat'); setBaru(null); muat(); } catch (e) { toast(e.message, 'bad'); } }}>Buat akun</button></>}>
        <div className="col" style={{ gap: 14 }}>
          <Field label="Nama"><input className="input" value={baru.nama} onChange={(e) => setBaru({ ...baru, nama: e.target.value })} /></Field>
          <div className="grid g2">
            <Field label="Username"><input className="input" value={baru.username} onChange={(e) => setBaru({ ...baru, username: e.target.value.toLowerCase() })} /></Field>
            <Field label="Peran"><select className="select" value={baru.role} onChange={(e) => setBaru({ ...baru, role: e.target.value })}><option value="CS">Customer Service</option><option value="ADMIN">Admin</option></select></Field>
          </div>
          <Field label="Email"><input className="input" type="email" value={baru.email} onChange={(e) => setBaru({ ...baru, email: e.target.value })} /></Field>
          <Field label="Password awal" hint="minimal 8 karakter"><input className="input" type="password" autoComplete="new-password" value={baru.password} onChange={(e) => setBaru({ ...baru, password: e.target.value })} /></Field>
        </div>
      </Modal>}
      {reset && <Modal title={`Reset password ${reset.nama}`} onClose={() => setReset(null)} footer={<><button className="btn btn-ghost" onClick={() => setReset(null)}>Batal</button><button className="btn btn-dark" onClick={async () => { await ubah(reset, { password: reset.password }, 'Password diperbarui'); setReset(null); }}>Simpan</button></>}>
        <Field label="Password baru" hint="minimal 8 karakter"><input className="input" type="password" autoComplete="new-password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} /></Field>
      </Modal>}
    </StaffShell>
  );
}
