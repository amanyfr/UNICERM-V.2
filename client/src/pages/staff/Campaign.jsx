import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, Modal, Field, Confirm, Empty, useToast, TierBadge, SegmenBadge } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import Orb from '../../components/Orb.jsx';
import { L, tgl, angka } from '../../format.js';

const SEG = ['LOYAL', 'REGULER', 'BARU', 'BERISIKO', 'TIDAK_AKTIF', 'PROSPEK'];
const WARNA = { DRAFT: '', DISETUJUI: 'info', TERKIRIM: 'ok' };

function Editor({ awal, reaktivasi, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(awal || { nama: '', jenis: reaktivasi ? 'REAKTIVASI' : 'CAMPAIGN', segmenTarget: reaktivasi ? ['TIDAK_AKTIF'] : ['LOYAL'], brandTarget: '', jenisPenawaran: 'DISKON', kodeVoucher: '', poinEkstra: '', goldLebihDulu: !reaktivasi, materiJudul: '', materiIsi: '' });
  const [perk, setPerk] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.post('/campaign/perkiraan', { segmenTarget: f.segmenTarget }).then(setPerk).catch(() => {}); }, [f.segmenTarget]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const toggle = (s) => setF({ ...f, segmenTarget: f.segmenTarget.includes(s) ? f.segmenTarget.filter((x) => x !== s) : [...f.segmenTarget, s] });
  const draf = async () => { setBusy(true); try { const r = await api.post('/campaign/draf-ai', f); setF({ ...f, materiJudul: r.judul, materiIsi: r.isi }); toast(r.ai ? 'Draf dibuat oleh AI' : 'Draf dibuat dari templat'); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } };
  const simpan = async () => { setBusy(true); try { const r = f.id ? await api.put(`/campaign/${f.id}`, f) : await api.post('/campaign', f); toast('Tersimpan sebagai draf'); onSaved(r.campaign); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } };
  return (
    <Modal title={f.id ? 'Ubah campaign' : reaktivasi ? 'Templat reaktivasi baru' : 'Campaign baru'} onClose={onClose} wide footer={<><button className="btn btn-ghost" onClick={onClose}>Batal</button><button className="btn btn-dark" disabled={busy} onClick={simpan}>Simpan draf</button></>}>
      <div className="col" style={{ gap: 14 }}>
        <Field label="Nama campaign"><input className="input" value={f.nama} onChange={set('nama')} /></Field>
        <div>
          <span className="small" style={{ fontWeight: 600 }}>Segmen target</span>
          <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{SEG.map((s) => <button type="button" key={s} className="chip" aria-pressed={f.segmenTarget.includes(s)} style={f.segmenTarget.includes(s) ? { background: 'var(--ink)', color: '#fff' } : undefined} onClick={() => toggle(s)}>{L.segmen[s]}</button>)}</div>
          {perk && <p className="tiny muted" style={{ margin: '6px 0 0' }}>Perkiraan penerima: {perk.total} customer ({perk.gold} Gold)</p>}
        </div>
        <div className="grid g3">
          <Field label="Jenis penawaran"><select className="select" value={f.jenisPenawaran} onChange={set('jenisPenawaran')}>{Object.entries(L.penawaran).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Brand"><select className="select" value={f.brandTarget || ''} onChange={set('brandTarget')}><option value="">Semua brand</option><option value="UNI_GIFT_STUDIO">Uni Gift Studio</option><option value="UNI_SMILES">Uni-Smiles</option></select></Field>
          {f.jenisPenawaran === 'POIN_EKSTRA' ? <Field label="Poin ekstra"><input className="input" type="number" min={1} value={f.poinEkstra || ''} onChange={set('poinEkstra')} /></Field>
            : <Field label="Awalan kode voucher" hint="tiap customer dapat kode unik"><input className="input mono" placeholder="HEMAT20" maxLength={12} value={f.kodeVoucher || ''} onChange={(e) => setF({ ...f, kodeVoucher: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></Field>}
        </div>
        {!reaktivasi && <label className="check"><input type="checkbox" checked={f.goldLebihDulu} onChange={set('goldLebihDulu')} />Gold menerima lebih dulu (tier lain 48 jam kemudian)</label>}
        <div className="card flat" style={{ background: 'rgba(255,255,255,.6)' }}>
          <div className="row between" style={{ marginBottom: 10 }}><span className="row" style={{ gap: 8 }}><Orb size={26} /><strong className="small">Materi email & notifikasi</strong></span><button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={draf}><Icon name="sparkle" size={14} />Buat draf dengan AI</button></div>
          <div className="col" style={{ gap: 10 }}>
            <Field label="Judul"><input className="input" value={f.materiJudul} onChange={set('materiJudul')} maxLength={120} /></Field>
            <Field label="Isi"><textarea className="textarea" rows={4} value={f.materiIsi} onChange={set('materiIsi')} /></Field>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// FR-F1–F9
export function CampaignList({ reaktivasi }) {
  const nav = useNavigate();
  const { data, loading, muat } = useApi('/campaign', { jenis: reaktivasi ? 'REAKTIVASI' : 'CAMPAIGN' });
  const [baru, setBaru] = useState(false);
  return (
    <StaffShell title={reaktivasi ? 'Templat reaktivasi' : 'Campaign'} desc={reaktivasi ? 'Templat aktif dikirim otomatis setiap hari pukul 09.00 WIB ke customer di segmen target, dengan satu pengingat setelah 14 hari.' : 'Buat penawaran per segmen, setujui, lalu kirim. Materi bisa dibuat dengan bantuan AI.'}
      actions={<button className="btn btn-white" onClick={() => setBaru(true)}><Icon name="plus" size={16} />{reaktivasi ? 'Templat baru' : 'Campaign baru'}</button>}>
      {loading ? <Loading /> : data.campaign.length === 0 ? <div className="card"><Empty title="Belum ada campaign" icon="mega" /></div> : (
        <div className="grid g2">{data.campaign.map((c) => (
          <Link key={c.id} to={`/admin/campaign/${c.id}`} className="card col" style={{ gap: 10, textDecoration: 'none' }}>
            <div className="row between"><span className={`badge ${WARNA[c.status]}`}>{reaktivasi ? (c.status === 'DISETUJUI' ? 'Aktif' : 'Nonaktif') : L.campaign[c.status]}</span><span className="badge">{L.penawaran[c.jenisPenawaran]}</span></div>
            <h2 className="h2">{c.nama}</h2>
            <p className="small muted" style={{ margin: 0 }}>{c.materiJudul}</p>
            <div className="row wrap" style={{ gap: 6 }}>{c.segmenTarget.map((s) => <SegmenBadge key={s} s={s} />)}</div>
            <div className="row wrap small muted" style={{ gap: 16, marginTop: 'auto' }}>
              {c.status === 'TERKIRIM' || reaktivasi ? <><span><strong style={{ color: 'var(--ink)' }}>{c.statistik.terkirim}</strong> terkirim</span><span><strong style={{ color: 'var(--ink)' }}>{c.statistik.diklaim}</strong> diklaim</span>{c.jenisPenawaran !== 'POIN_EKSTRA' && <span><strong style={{ color: 'var(--ink)' }}>{c.statistik.dipakai}</strong> dipakai</span>}<span><strong style={{ color: 'var(--ink)' }}>{c.statistik.kembaliAktif}</strong> kembali bertransaksi</span></> : <span>Perkiraan {c.perkiraanPenerima} penerima</span>}
            </div>
          </Link>
        ))}</div>
      )}
      {baru && <Editor reaktivasi={reaktivasi} onClose={() => setBaru(false)} onSaved={(c) => { setBaru(false); nav(`/admin/campaign/${c.id}`); muat(); }} />}
    </StaffShell>
  );
}

export function CampaignDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { data, loading, muat } = useApi(`/campaign/${id}`);
  const [edit, setEdit] = useState(false);
  const [kirim, setKirim] = useState(false);
  const [hapus, setHapus] = useState(false);
  if (loading && !data) return <StaffShell title="Campaign"><Loading /></StaffShell>;
  const c = data.campaign;
  const rk = c.jenis === 'REAKTIVASI';
  const aksi = async (p, msg) => { try { await api.post(p); toast(msg); muat(); } catch (e) { toast(e.message, 'bad'); } };
  const st = c.statistik;
  return (
    <StaffShell title={c.nama} desc={<><Link to={rk ? '/admin/reaktivasi' : '/admin/campaign'} style={{ color: '#fff' }}>← {rk ? 'Templat reaktivasi' : 'Campaign'}</Link> · {rk ? (c.status === 'DISETUJUI' ? 'Aktif' : 'Nonaktif') : L.campaign[c.status]}{c.disetujuiOleh ? ` · disetujui ${c.disetujuiOleh.nama}` : ''}{c.tanggalKirim ? ` · dikirim ${tgl(c.tanggalKirim)}` : ''}</>}
      actions={<>
        {c.status !== 'TERKIRIM' && <button className="btn btn-glass" onClick={() => setEdit(true)}><Icon name="edit" size={16} />Ubah</button>}
        {c.status === 'DRAFT' && <button className="btn btn-white" onClick={() => aksi(`/campaign/${id}/setujui`, rk ? 'Templat diaktifkan' : 'Campaign disetujui')}><Icon name="check" size={16} />{rk ? 'Aktifkan' : 'Setujui'}</button>}
        {c.status === 'DISETUJUI' && !rk && <button className="btn btn-white" onClick={() => setKirim(true)}><Icon name="send" size={16} />Kirim sekarang</button>}
        {c.status === 'DISETUJUI' && rk && <button className="btn btn-glass" onClick={() => aksi(`/campaign/${id}/nonaktifkan`, 'Templat dinonaktifkan')}>Nonaktifkan</button>}
      </>}>
      <div className="grid g-side">
        <div className="stack">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
            <div className="card tight stat"><span className="l">Penerima</span><span className="v">{st.penerima}</span></div>
            <div className="card tight stat"><span className="l">Terkirim</span><span className="v">{st.terkirim}</span></div>
            <div className="card tight stat"><span className="l">Diklaim</span><span className="v">{st.diklaim}</span><span className="tiny muted">{st.terkirim ? Math.round((st.diklaim / st.terkirim) * 100) : 0}%</span></div>
            {c.jenisPenawaran !== 'POIN_EKSTRA' && <div className="card tight stat"><span className="l">Voucher dipakai</span><span className="v">{st.dipakai}</span><span className="tiny muted">{st.diklaim ? Math.round((st.dipakai / st.diklaim) * 100) : 0}% dari diklaim{st.nilaiVoucher ? ` · Rp${angka(st.nilaiVoucher)}` : ''}</span></div>}
            <div className="card tight stat"><span className="l">Kembali bertransaksi</span><span className="v">{st.kembaliAktif}</span><span className="tiny muted">dalam 30 hari</span></div>
          </div>
          <div className="card">
            <h2 className="h3" style={{ marginBottom: 8 }}>Penerima</h2>
            {data.penawaran.length === 0 ? <Empty title={rk ? 'Belum ada penerima' : 'Belum dikirim'} icon="mega" /> : <div className="table-wrap"><table className="table"><thead><tr><th>Customer</th><th>Tier</th><th>Dikirim</th><th>Kode</th><th>Status</th></tr></thead>
              <tbody>{data.penawaran.map((p) => <tr key={p.id}><td><Link to={`/admin/customer/${p.customer.id}`}>{p.customer.nama}</Link></td><td><TierBadge tier={p.customer.tier} /></td><td className="small">{tgl(p.dikirimPada)}{new Date(p.dikirimPada) > new Date() && <span className="badge warn" style={{ marginLeft: 6 }}>terjadwal</span>}</td><td className="mono small">{p.kodeVoucher || '—'}</td><td>{p.dipakaiPada ? <span className="badge dark" title={p.transaksiVoucher ? `Pesanan ${p.transaksiVoucher.nomorPesanan}` : undefined}>Dipakai</span> : <span className={`badge ${p.status === 'DIKLAIM' ? 'ok' : p.status === 'KEDALUWARSA' ? '' : 'info'}`}>{{ TERKIRIM: 'Terkirim', DIKLAIM: 'Diklaim', KEDALUWARSA: 'Kedaluwarsa' }[p.status]}</span>}</td></tr>)}</tbody></table></div>}
          </div>
        </div>
        <div className="stack">
          <div className="card" style={{ background: 'linear-gradient(135deg, rgba(255,246,214,.95), rgba(251,227,184,.9))' }}>
            <p className="kicker">Pratinjau penawaran</p>
            <span className="badge dark">{L.penawaran[c.jenisPenawaran]}</span>
            <h2 className="h2" style={{ margin: '10px 0 6px' }}>{c.materiJudul}</h2>
            <p className="muted" style={{ margin: 0 }}>{c.materiIsi}</p>
            {c.jenisPenawaran !== 'POIN_EKSTRA' && <p className="small" style={{ margin: '10px 0 0' }}>Kode unik per customer, contoh <span className="mono" style={{ fontWeight: 700 }}>{c.kodeVoucher || 'PROMO'}-7KQ2</span></p>}
            {c.poinEkstra && <p style={{ fontWeight: 700, margin: '10px 0 0' }}>+{c.poinEkstra} poin di transaksi berikutnya</p>}
          </div>
          <div className="card small col" style={{ gap: 8 }}>
            <div className="row between"><span className="muted">Segmen</span><span className="row wrap" style={{ gap: 4, justifyContent: 'flex-end' }}>{c.segmenTarget.map((s) => <SegmenBadge key={s} s={s} />)}</span></div>
            <div className="row between"><span className="muted">Brand</span><span>{c.brandTarget ? L.brand[c.brandTarget] : 'Semua brand'}</span></div>
            {!rk && <div className="row between"><span className="muted">Gold lebih dulu</span><span>{c.goldLebihDulu ? 'Ya, 48 jam' : 'Tidak'}</span></div>}
            <div className="row between"><span className="muted">Masa berlaku</span><span>30 hari sejak diterima</span></div>
          </div>
          {c.status !== 'TERKIRIM' && st.penerima === 0 && <button className="btn btn-ghost" onClick={() => setHapus(true)}><Icon name="trash" size={15} />Hapus</button>}
        </div>
      </div>
      {edit && <Editor awal={{ ...c, brandTarget: c.brandTarget || '', kodeVoucher: c.kodeVoucher || '', poinEkstra: c.poinEkstra || '' }} reaktivasi={rk} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); muat(); }} />}
      {kirim && <Confirm title="Kirim campaign?" yes="Kirim" onClose={() => setKirim(false)} onYes={async () => { const r = await api.post(`/campaign/${id}/kirim`); toast(`Dikirim ke ${r.penerima} customer`); muat(); }}>Penawaran dikirim lewat notifikasi dan email ke customer di segmen target{c.goldLebihDulu ? '. Gold menerima sekarang, tier lain 48 jam kemudian' : ''}. Customer yang berhenti berlangganan hanya menerima notifikasi di aplikasi.</Confirm>}
      {hapus && <Confirm title="Hapus campaign?" danger yes="Hapus" onClose={() => setHapus(false)} onYes={async () => { await api.del(`/campaign/${id}`); toast('Campaign dihapus'); nav(rk ? '/admin/reaktivasi' : '/admin/campaign'); }}>Draf ini akan dihapus permanen.</Confirm>}
    </StaffShell>
  );
}
