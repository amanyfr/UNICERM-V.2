import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { StaffShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Prioritas, StatusTiket, Field, Modal, useToast, TierBadge, SegmenBadge } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { L, rupiah, sisaWaktu, tgl, tglJam } from '../../format.js';

// FR-C5–C7, FR-C9, FR-C12
export default function TiketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  const toast = useToast();
  const { data, loading, error, muat } = useApi(`/tiket/${id}`);
  const [isi, setIsi] = useState('');
  const [internal, setInternal] = useState(false);
  const [selesai, setSelesai] = useState(false);
  const [solusi, setSolusi] = useState('');
  const [esk, setEsk] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [tab, setTab] = useState('tiket');
  useEffect(() => { if (data) setSolusi(data.tiket.solusi || ''); }, [data]);
  if (loading && !data) return <StaffShell title="Tiket"><Loading /></StaffShell>;
  if (error) return <StaffShell title="Tiket"><ErrorBox error={error} /></StaffShell>;
  const t = data.tiket;
  const s = sisaWaktu(t.batasWaktu);
  const ubah = async (body, pesan) => { try { await api.patch(`/tiket/${id}`, body); toast(pesan); muat(); return true; } catch (e) { toast(e.message, 'bad'); return false; } };
  const kunci = t.tereskalasi && !admin;
  const back = admin ? '/admin/tiket' : '/cs';
  return (
    <StaffShell title={t.judul} desc={<><Link to={back} style={{ color: '#fff' }}>← Kembali</Link> · <span className="mono">{t.nomorTiket}</span> · {L.kanal[t.kanalAsal]} · {L.brand[t.brand]}</>}
      actions={t.status !== 'SELESAI' && <>
        {!t.penangan && <button className="btn btn-glass" onClick={() => ubah({ ambil: true, status: 'DIPROSES' }, 'Tiket diambil')}>Ambil tiket</button>}
        {!t.tereskalasi && <button className="btn btn-glass" onClick={() => setEsk(true)}><Icon name="alert" size={16} />Eskalasi</button>}
        <button className="btn btn-white" disabled={kunci} title={kunci ? 'Tiket tereskalasi hanya dapat ditutup Admin' : undefined} onClick={() => setSelesai(true)}><Icon name="check" size={16} />Tandai selesai</button>
      </>}>
      <div className="grid g-side">
        <div className="card">
          {data.chat.length > 0 && <div className="tabs" role="tablist" style={{ marginBottom: 16 }}>
            <button role="tab" className="tab" aria-selected={tab === 'tiket'} onClick={() => setTab('tiket')}>Percakapan tiket</button>
            <button role="tab" className="tab" aria-selected={tab === 'chat'} onClick={() => setTab('chat')}>Riwayat Uni Bot</button>
          </div>}
          {tab === 'chat' ? (
            <div className="col" style={{ gap: 10 }}>{data.chat.map((p) => <div key={p.id} className={p.pengirim === 'CUSTOMER' ? 'bubble-me' : 'bubble-bot'} style={{ maxWidth: '85%', alignSelf: p.pengirim === 'CUSTOMER' ? 'flex-end' : 'flex-start' }}>{p.isi}</div>)}</div>
          ) : (
            <div className="col" style={{ gap: 12 }}>
              {data.pesan.map((p) => p.pengirimTipe === 'SISTEM' ? (
                <div key={p.id} className="tiny muted" style={{ textAlign: 'center', padding: '2px 0' }}>{p.catatanInternal && <span className="badge" style={{ height: 18, marginRight: 6 }}>internal</span>}{p.isi} · {tglJam(p.dibuatPada)}</div>
              ) : p.catatanInternal ? (
                <div key={p.id} className="card flat tight" style={{ background: 'var(--warn-bg)' }}><div className="tiny muted">Catatan internal · {p.pengirimNama} · {tglJam(p.dibuatPada)}</div>{p.isi}</div>
              ) : (
                <div key={p.id} style={{ alignSelf: p.pengirimTipe === 'CUSTOMER' ? 'flex-start' : 'flex-end', maxWidth: '82%' }}>
                  <div className="tiny muted" style={{ marginBottom: 4, textAlign: p.pengirimTipe === 'CUSTOMER' ? 'left' : 'right' }}>{p.pengirimNama || t.namaKontak} · {tglJam(p.dibuatPada)}</div>
                  <div className={p.pengirimTipe === 'CUSTOMER' ? 'bubble-bot' : 'bubble-me'} style={{ maxWidth: '100%' }}>{p.isi}</div>
                </div>
              ))}
            </div>
          )}
          {t.status === 'SELESAI' ? (
            <div className="card flat" style={{ marginTop: 18, background: 'var(--ok-bg)' }}><p className="kicker" style={{ color: 'var(--ok)' }}>Solusi · ditutup {tglJam(t.ditutupPada)}{t.terlambat ? ' · terlambat' : ''}</p>{t.solusi}{t.skorPenilaian && <p className="small" style={{ margin: '8px 0 0' }}>Penilaian customer: {'★'.repeat(t.skorPenilaian)}{t.komentarPenilaian ? ` — “${t.komentarPenilaian}”` : ''}</p>}</div>
          ) : (
            <form style={{ marginTop: 18 }} onSubmit={async (e) => { e.preventDefault(); try { await api.post(`/tiket/${id}/pesan`, { isi, internal }); setIsi(''); muat(); } catch (e2) { toast(e2.message, 'bad'); } }}>
              <textarea className="textarea" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder={internal ? 'Catatan internal (tidak terlihat customer)…' : `Balas ke ${t.namaKontak}…`} aria-label="Balasan" style={{ background: internal ? 'var(--warn-bg)' : undefined }} />
              <div className="row between" style={{ marginTop: 10 }}>
                <label className="check" style={{ alignItems: 'center' }}><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />Catatan internal</label>
                <button className="btn btn-dark btn-sm" disabled={!isi.trim()}><Icon name="send" size={15} />{internal ? 'Simpan catatan' : 'Kirim balasan'}</button>
              </div>
            </form>
          )}
        </div>
        <div className="stack">
          <div className="card col" style={{ gap: 10 }}>
            <div className="row wrap" style={{ gap: 6 }}><StatusTiket status={t.status} /><Prioritas p={t.prioritas} />{t.tereskalasi && <span className="badge bad">Eskalasi {t.alasanEskalasi === 'OTOMATIS' ? 'otomatis' : 'manual'}</span>}</div>
            {t.status !== 'SELESAI' && <div className="alert" style={{ background: s.kritis ? 'var(--bad-bg)' : 'rgba(34,34,34,.05)', color: s.kritis ? 'var(--bad)' : undefined }}><Icon name="clock" size={15} style={{ verticalAlign: -3 }} /> Batas {tglJam(t.batasWaktu)} · {s.teks}</div>}
            {t.status !== 'SELESAI' && <>
              <Field label="Kategori"><select className="select" value={t.kategori} onChange={(e) => ubah({ kategori: e.target.value }, 'Kategori diperbarui')}>{Object.entries(L.kategori).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Prioritas"><select className="select" value={t.prioritas} onChange={(e) => ubah({ prioritas: e.target.value }, 'Prioritas diperbarui')}>{Object.entries(L.prioritas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            </>}
            <div className="small col" style={{ gap: 6 }}>
              <div className="row between"><span className="muted">Penangan</span><span>{t.penangan?.nama || '—'}</span></div>
              <div className="row between"><span className="muted">Dibuat</span><span>{tglJam(t.dibuatPada)}</span></div>
              {t.nomorPesanan && <div className="row between"><span className="muted">No. pesanan</span><span className="mono">{t.nomorPesanan}</span></div>}
            </div>
          </div>
          <div className="card">
            <p className="kicker">Kontak</p>
            <strong>{t.namaKontak}</strong><div className="small muted">{t.kontak}</div>
            {t.customer ? <div style={{ marginTop: 10 }}>
              <div className="row wrap" style={{ gap: 6 }}><TierBadge tier={t.customer.tier} /><SegmenBadge s={t.customer.segmen} /></div>
              <Link to={`${admin ? '/admin' : '/cs'}/customer/${t.customer.id}`} className="btn btn-light btn-sm" style={{ marginTop: 10 }}>Lihat customer</Link>
            </div> : <p className="tiny muted" style={{ margin: '8px 0 0' }}>Belum punya akun. Tiket terhubung otomatis bila mendaftar dengan kontak ini.</p>}
          </div>
          {data.transaksi && <div className="card"><p className="kicker">Pesanan terkait</p><strong>{data.transaksi.produk}</strong><div className="small muted">{L.kanal[data.transaksi.kanal]} · {tgl(data.transaksi.tanggal)} · {rupiah(data.transaksi.nilai)}</div></div>}
          {data.riwayat.length > 0 && <div className="card"><p className="kicker">Tiket lain customer ini</p><div className="list">{data.riwayat.map((r) => <Link key={r.id} to={`${admin ? '/admin' : '/cs'}/tiket/${r.id}`} className="item"><div className="grow small"><span className="mono muted">{r.nomorTiket}</span> {r.judul}</div><StatusTiket status={r.status} /></Link>)}</div></div>}
        </div>
      </div>
      {selesai && <Modal title="Tandai tiket selesai" onClose={() => setSelesai(false)} footer={<><button className="btn btn-ghost" onClick={() => setSelesai(false)}>Batal</button><button className="btn btn-dark" disabled={!solusi.trim()} onClick={async () => { if (await ubah({ status: 'SELESAI', solusi }, 'Tiket selesai. Customer sudah diberi tahu.')) setSelesai(false); }}>Selesaikan</button></>}>
        <Field label="Solusi yang diberikan" hint="dikirim ke customer"><textarea className="textarea" value={solusi} onChange={(e) => setSolusi(e.target.value)} autoFocus /></Field>
      </Modal>}
      {esk && <Modal title="Eskalasi ke Admin" onClose={() => setEsk(false)} footer={<><button className="btn btn-ghost" onClick={() => setEsk(false)}>Batal</button><button className="btn btn-dark" onClick={async () => { try { await api.post(`/tiket/${id}/eskalasi`, { catatan }); toast('Tiket dieskalasi ke Admin'); setEsk(false); muat(); } catch (e) { toast(e.message, 'bad'); } }}>Eskalasi</button></>}>
        <p className="muted" style={{ marginTop: 0 }}>Setelah dieskalasi, tiket hanya dapat ditutup oleh Admin.</p>
        <Field label="Alasan (catatan internal)"><textarea className="textarea" value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Field>
      </Modal>}
    </StaffShell>
  );
}
