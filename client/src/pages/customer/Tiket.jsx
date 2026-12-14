import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Empty, StatusTiket, Tabs, useToast } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import Orb from '../../components/Orb.jsx';
import { L, sisaWaktu, tgl, tglJam } from '../../format.js';

// FR-C8: Tiket saya, tab Aktif dan Selesai.
export function TiketSaya() {
  const [tab, setTab] = useState('aktif');
  const { data, loading, error, muat } = useApi('/me/tiket', { tab });
  return (
    <CustomerShell kicker="Bantuan" title="Tiket saya" actions={<Link to="/chat" className="btn btn-dark"><Icon name="plus" size={16} />Laporkan kendala</Link>}>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'aktif', label: 'Aktif', n: data?.jumlah.aktif }, { value: 'selesai', label: 'Selesai', n: data?.jumlah.selesai }]} label="Status tiket" />
      <div className="card" style={{ marginTop: 16 }}>
        {loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={muat} /> : data.tiket.length === 0 ? (
          <Empty title={tab === 'aktif' ? 'Tidak ada tiket aktif' : 'Belum ada tiket selesai'} icon="check">Kendala baru? Ceritakan ke Uni Bot dan tiket dibuat otomatis.</Empty>
        ) : (
          <div className="list">{data.tiket.map((t) => {
            const s = sisaWaktu(t.batasWaktu);
            return (
              <Link key={t.id} to={`/tiket/${t.id}`} className="item">
                <span className="icon-btn" style={{ width: 40, height: 40, background: t.status === 'SELESAI' ? 'var(--ok-bg)' : 'var(--warn-bg)', border: 0 }}><Icon name={t.status === 'SELESAI' ? 'check' : 'ticket'} size={16} /></span>
                <div className="grow">
                  <strong>{t.judul}</strong>
                  <div className="small muted"><span className="mono">{t.nomorTiket}</span> · {L.brand[t.brand]} · {t.status === 'SELESAI' ? `selesai ${tgl(t.ditutupPada)}` : s.kritis ? 'segera dibalas' : `dibalas ${s.teks}`}</div>
                </div>
                {t.status === 'SELESAI' && !t.skorPenilaian && <span className="badge yellow">Beri nilai</span>}
                <StatusTiket status={t.status} />
              </Link>
            );
          })}</div>
        )}
      </div>
    </CustomerShell>
  );
}

export function TiketSayaDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, muat } = useApi(`/me/tiket/${id}`);
  const [balas, setBalas] = useState('');
  const [skor, setSkor] = useState(0);
  const [komentar, setKomentar] = useState('');
  if (loading && !data) return <CustomerShell><Loading /></CustomerShell>;
  if (error) return <CustomerShell><ErrorBox error={error} /></CustomerShell>;
  const t = data.tiket;
  const s = sisaWaktu(t.batasWaktu);
  return (
    <CustomerShell kicker={<Link to="/tiket" style={{ color: 'inherit' }}>← Tiket saya</Link>} title={t.judul}>
      <div className="grid g-side">
        <div className="card">
          <div className="col" style={{ gap: 14 }}>
            {t.pesan.map((p) => p.pengirimTipe === 'CUSTOMER' ? (
              <div key={p.id} className="bubble-me">{p.isi}<div className="tiny" style={{ opacity: .6, marginTop: 4 }}>{tglJam(p.dibuatPada)}</div></div>
            ) : p.pengirimTipe === 'SISTEM' ? (
              <div key={p.id} className="tiny muted" style={{ textAlign: 'center' }}>{p.isi} · {tglJam(p.dibuatPada)}</div>
            ) : (
              <div key={p.id} className="row top" style={{ gap: 10, maxWidth: '88%' }}>
                <span className="avatar y" style={{ width: 32, height: 32, fontSize: 12 }}>CS</span>
                <div><div className="tiny muted" style={{ marginBottom: 4 }}>{p.pengirimNama} · {tglJam(p.dibuatPada)}</div><div className="bubble-bot">{p.isi}</div></div>
              </div>
            ))}
          </div>
          {t.status !== 'SELESAI' ? (
            <form className="composer" style={{ marginTop: 20 }} onSubmit={async (e) => { e.preventDefault(); try { await api.post(`/me/tiket/${id}/balas`, { isi: balas }); setBalas(''); muat(); } catch (e2) { toast(e2.message, 'bad'); } }}>
              <textarea rows={1} value={balas} onChange={(e) => setBalas(e.target.value)} placeholder="Tulis balasan untuk CS…" aria-label="Balasan" />
              <button className="btn btn-dark" style={{ width: 44, height: 44, minHeight: 44, padding: 0 }} aria-label="Kirim" disabled={!balas.trim()}><Icon name="send" size={17} /></button>
            </form>
          ) : (
            <div className="card flat" style={{ marginTop: 20, background: 'var(--ok-bg)' }}>
              <p className="kicker" style={{ color: 'var(--ok)' }}>Solusi</p><p style={{ margin: 0 }}>{t.solusi}</p>
            </div>
          )}
        </div>
        <div className="stack">
          <div className="card">
            <div className="row between"><span className="badge dark mono">{t.nomorTiket}</span><StatusTiket status={t.status} /></div>
            <div className="col small" style={{ gap: 8, marginTop: 14 }}>
              <div className="row between"><span className="muted">Kategori</span><span>{t.kategoriLabel}</span></div>
              <div className="row between"><span className="muted">Brand</span><span>{L.brand[t.brand]}</span></div>
              {t.nomorPesanan && <div className="row between"><span className="muted">Nomor pesanan</span><span className="mono">{t.nomorPesanan}</span></div>}
              <div className="row between"><span className="muted">Dibuat</span><span>{tglJam(t.dibuatPada)}</span></div>
              {t.penangan && <div className="row between"><span className="muted">Ditangani</span><span>{t.penangan}</span></div>}
              {t.status !== 'SELESAI' && <div className="row between"><span className="muted">Batas balasan</span><span style={{ color: s.kritis ? 'var(--bad)' : undefined }}>{s.teks}</span></div>}
            </div>
          </div>
          {t.status === 'SELESAI' && (
            <div className="card">
              <h2 className="h3">Penilaian layanan</h2>
              {t.skorPenilaian ? <p className="muted">Kamu memberi {'★'.repeat(t.skorPenilaian)}{'☆'.repeat(5 - t.skorPenilaian)}{t.komentarPenilaian ? ` — “${t.komentarPenilaian}”` : ''}. Terima kasih!</p> : (
                <form className="col" style={{ gap: 10, marginTop: 10 }} onSubmit={async (e) => { e.preventDefault(); try { await api.post(`/me/tiket/${id}/nilai`, { skor, komentar }); toast('Terima kasih atas penilaianmu'); muat(); } catch (e2) { toast(e2.message, 'bad'); } }}>
                  <div className="row" role="radiogroup" aria-label="Skor 1 sampai 5">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={skor === n} aria-label={`${n} bintang`} onClick={() => setSkor(n)} style={{ border: 0, background: 'none', fontSize: 28, cursor: 'pointer', color: n <= skor ? 'var(--amber)' : '#D8CFC0' }}>★</button>)}</div>
                  <textarea className="textarea" rows={2} placeholder="Komentar (opsional)" value={komentar} onChange={(e) => setKomentar(e.target.value)} />
                  <button className="btn btn-dark btn-sm" disabled={!skor}>Kirim penilaian</button>
                </form>
              )}
            </div>
          )}
          <Link to="/chat" className="card row" style={{ textDecoration: 'none', gap: 12 }}><Orb size={36} /><span className="small">Ada kendala lain? <strong>Tanya Uni Bot</strong></span></Link>
        </div>
      </div>
    </CustomerShell>
  );
}
