import { useState } from 'react';
import { api } from '../../api.js';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Modal, Tabs, TierBadge, Salin, useToast, Empty } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, L, tgl } from '../../format.js';

export default function Poin() {
  const { data, loading, error, muat } = useApi('/me/poin');
  const toast = useToast();
  const [tab, setTab] = useState('katalog');
  const [pilih, setPilih] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <CustomerShell><Loading /></CustomerShell>;
  if (error) return <CustomerShell><ErrorBox error={error} onRetry={muat} /></CustomerShell>;
  const { profil: p, progres, pengali, batasTier, katalog, riwayat, penukaran } = data;
  const aktif = penukaran.filter((x) => x.status === 'AKTIF');
  return (
    <CustomerShell kicker="Loyalitas" title="Poin & benefit">
      <div className="grid g3">
        <div className="card stat"><span className="l">Saldo poin</span><span className="v">{angka(p.saldoPoin)}</span><span className="tiny muted">Total terkumpul {angka(p.totalPoinTerkumpul)}</span></div>
        <div className="card stat"><span className="l">Tier</span><span className="row" style={{ gap: 8 }}><TierBadge tier={p.tier} /><span className="small muted">pengali ×{String(pengali[p.tier]).replace('.', ',')}</span></span>
          {progres.berikutnya ? <><div className="progress" style={{ marginTop: 8 }}><i style={{ width: `${progres.persen}%` }} /></div><span className="tiny muted">{angka(progres.kurang)} poin lagi ke {L.tier[progres.berikutnya]}</span></> : <span className="tiny muted">Tier tertinggi · akses penawaran lebih dulu</span>}
        </div>
        <div className="card stat"><span className="l">Cara dapat poin</span><span className="small">Rp1.000 = 1 poin × pengali tier. Silver {angka(batasTier.SILVER)}, Gold {angka(batasTier.GOLD)} poin terkumpul.</span></div>
      </div>
      <div style={{ margin: '22px 0 14px' }}>
        <Tabs value={tab} onChange={setTab} items={[{ value: 'katalog', label: 'Tukar benefit' }, { value: 'kode', label: 'Kode saya', n: aktif.length }, { value: 'riwayat', label: 'Riwayat poin' }]} />
      </div>
      {tab === 'katalog' && <div className="grid g3">{katalog.map((b) => (
        <div key={b.id} className="card col" style={{ gap: 8, opacity: b.bisaDitukar ? 1 : .72 }}>
          <div className="row between"><span className="badge">{L.brand[b.brand]}</span>{b.khususTier && <TierBadge tier={b.khususTier} />}</div>
          <h3 className="h3" style={{ marginTop: 4 }}>{b.nama}</h3>
          <p className="small muted" style={{ margin: 0, flex: 1 }}>{b.deskripsi}</p>
          {b.kuotaPerCustomer && <p className="tiny muted" style={{ margin: 0 }}>Kuota {b.kuotaTerpakai}/{b.kuotaPerCustomer}{b.periodeKuota === 'TAHUNAN' ? ' per tahun' : ''}</p>}
          <div className="row between" style={{ marginTop: 6 }}><strong style={{ fontSize: 18 }}>{angka(b.poinDibutuhkan)} <span className="small muted">poin</span></strong>
            {b.bisaDitukar ? <button className="btn btn-dark btn-sm" onClick={() => setPilih(b)}>Tukar</button> : <span className="tiny muted">{b.alasan}</span>}
          </div>
        </div>
      ))}</div>}
      {tab === 'kode' && <div className="card">{penukaran.length ? <div className="list">{penukaran.map((x) => (
        <div key={x.id} className="item wrap">
          <div className="grow"><strong>{x.benefit.nama}</strong><div className="small muted">Berlaku sampai {tgl(x.berlakuSampai)} · {angka(x.poin)} poin</div></div>
          <span className="mono" style={{ fontWeight: 700, fontSize: 16 }}>{x.kode}</span>
          <span className={`badge ${x.status === 'AKTIF' ? 'ok' : ''}`}>{L.penukaran[x.status]}</span>
          {x.status === 'AKTIF' && <Salin teks={x.kode} />}
        </div>
      ))}</div> : <Empty title="Belum ada kode penukaran" icon="gift" />}</div>}
      {tab === 'riwayat' && <div className="card"><div className="table-wrap"><table className="table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Sumber</th><th style={{ textAlign: 'right' }}>Poin</th><th style={{ textAlign: 'right' }}>Saldo</th></tr></thead>
        <tbody>{riwayat.map((r) => <tr key={r.id}><td>{tgl(r.dibuatPada)}</td><td>{r.keterangan}</td><td><span className="badge">{L.sumber[r.sumber]}</span></td><td style={{ textAlign: 'right', fontWeight: 600, color: r.jumlah > 0 ? 'var(--ok)' : 'var(--bad)' }}>{r.jumlah > 0 ? '+' : ''}{angka(r.jumlah)}</td><td style={{ textAlign: 'right' }}>{angka(r.saldoSetelah)}</td></tr>)}</tbody></table></div></div>}

      {pilih && <Modal title="Tukar poin" onClose={() => setPilih(null)} footer={<>
        <button className="btn btn-ghost" onClick={() => setPilih(null)}>Batal</button>
        <button className="btn btn-dark" disabled={busy} onClick={async () => { setBusy(true); try { const r = await api.post('/me/tukar', { benefitId: pilih.id }); setHasil({ ...r.penukaran, nama: pilih.nama }); setPilih(null); muat(); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } }}>Tukar {angka(pilih.poinDibutuhkan)} poin</button>
      </>}>
        <p style={{ marginTop: 0 }}><strong>{pilih.nama}</strong></p>
        <p className="muted">Saldo setelah penukaran: <strong>{angka(p.saldoPoin - pilih.poinDibutuhkan)}</strong> poin. Kode berlaku 90 hari; jika tidak dipakai, poin dikembalikan.</p>
      </Modal>}
      {hasil && <Modal title="Penukaran berhasil" onClose={() => { setHasil(null); setTab('kode'); }}>
        <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 10 }}>
          <span className="icon-btn" style={{ width: 56, height: 56, background: 'var(--ok-bg)', border: 0, color: 'var(--ok)' }}><Icon name="check" size={26} /></span>
          <p className="muted" style={{ margin: 0 }}>{hasil.nama}</p>
          <div className="mono" style={{ fontSize: 30, fontWeight: 700 }}>{hasil.kode}</div>
          <p className="small muted" style={{ margin: 0 }}>Tunjukkan kode ini ke CS saat bertransaksi. Berlaku sampai {tgl(hasil.berlakuSampai)}.</p>
          <Salin teks={hasil.kode} />
        </div>
      </Modal>}
    </CustomerShell>
  );
}
