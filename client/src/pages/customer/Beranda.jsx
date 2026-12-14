import { Link } from 'react-router-dom';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, ErrorBox, Empty, StatusTiket, TierBadge, Salin } from '../../components/ui.jsx';
import Orb from '../../components/Orb.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, L, relatif, sisaWaktu, tgl } from '../../format.js';

export default function Beranda() {
  const { data, error, loading, muat } = useApi('/me/ringkasan');
  if (loading && !data) return <CustomerShell><Loading /></CustomerShell>;
  if (error) return <CustomerShell><ErrorBox error={error} onRetry={muat} /></CustomerShell>;
  const { profil: p, progres, pengali, tiketAktif, penawaran, notifikasi, riwayatPoin } = data;
  return (
    <CustomerShell kicker={`Halo, ${p.nama.split(' ')[0]}`} title="Beranda">
      {!p.profilLengkap && (
        <div className="card tight row wrap between" style={{ marginBottom: 16, background: 'var(--warn-bg)' }}>
          <span><strong>Lengkapi nomor WhatsApp</strong> <span className="muted">agar transaksi WA tercatat otomatis.</span></span>
          <Link to="/lengkapi-profil" className="btn btn-dark btn-sm">Lengkapi</Link>
        </div>
      )}
      <div className="grid g-side">
        <div className="stack">
          <section className="card" style={{ background: 'linear-gradient(135deg, #161616 0%, #2A2520 100%)', color: '#fff', border: 0, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', right: -20, top: -20, opacity: .95 }}><Orb size={150} glow /></div>
            <div style={{ position: 'relative', maxWidth: '62%' }}>
              <p className="kicker" style={{ color: 'rgba(255,255,255,.6)' }}>Saldo poin</p>
              <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1 }}>{angka(p.saldoPoin)}</div>
              <div className="row wrap" style={{ marginTop: 12, gap: 8 }}><TierBadge tier={p.tier} /><span className="small" style={{ color: 'rgba(255,255,255,.7)' }}>Pengali ×{String(pengali).replace('.', ',')}</span></div>
            </div>
            <div style={{ position: 'relative', marginTop: 22 }}>
              {progres.berikutnya ? <>
                <div className="row between small" style={{ marginBottom: 6, color: 'rgba(255,255,255,.75)' }}><span>Menuju {L.tier[progres.berikutnya]}</span><span>{angka(progres.kurang)} poin lagi</span></div>
                <div className="progress" style={{ background: 'rgba(255,255,255,.14)' }}><i style={{ width: `${progres.persen}%` }} /></div>
              </> : <p className="small" style={{ margin: 0, color: 'rgba(255,255,255,.75)' }}>Kamu di tier tertinggi. Dapatkan penawaran lebih dulu!</p>}
            </div>
            <div className="row wrap" style={{ marginTop: 18, gap: 8, position: 'relative' }}>
              <Link to="/poin" className="btn btn-yellow btn-sm">Tukar poin</Link>
              <Link to="/klaim" className="btn btn-glass btn-sm">Klaim pesanan</Link>
            </div>
          </section>

          <section className="card">
            <div className="row between" style={{ marginBottom: 8 }}><div><p className="kicker">Bantuan</p><h2 className="h2">Tiket aktif</h2></div><Link to="/tiket" className="btn btn-ghost btn-sm">Semua<Icon name="arrow" size={14} /></Link></div>
            {tiketAktif.length ? <div className="list">{tiketAktif.map((t) => {
              const s = sisaWaktu(t.batasWaktu);
              return (
                <Link key={t.id} to={`/tiket/${t.id}`} className="item">
                  <span className="icon-btn" style={{ width: 38, height: 38, background: 'var(--warn-bg)', border: 0 }}><Icon name="ticket" size={16} /></span>
                  <div className="grow"><strong>{t.judul}</strong><div className="small muted"><span className="mono">{t.nomorTiket}</span> · {s.kritis ? 'segera dibalas' : `dibalas ${s.teks}`}</div></div>
                  <StatusTiket status={t.status} />
                </Link>
              );
            })}</div> : <Empty title="Tidak ada tiket aktif" icon="check">Ada kendala? <Link to="/chat">Tanya Uni Bot</Link></Empty>}
          </section>

          <section className="card">
            <div className="row between" style={{ marginBottom: 8 }}><div><p className="kicker">Untukmu</p><h2 className="h2">Penawaran</h2></div><Link to="/penawaran" className="btn btn-ghost btn-sm">Semua<Icon name="arrow" size={14} /></Link></div>
            {penawaran.length ? <div className="grid g2">{penawaran.map((o) => (
              <Link key={o.id} to="/penawaran" className="card flat tight" style={{ textDecoration: 'none', background: 'linear-gradient(135deg, #FFF6D6, #FBE3B8)' }}>
                <span className="badge dark">{L.penawaran[o.jenisPenawaran]}</span>
                <p className="h3" style={{ margin: '10px 0 4px' }}>{o.judul}</p>
                <p className="small muted" style={{ margin: 0 }}>Berlaku sampai {tgl(o.berlakuSampai)}</p>
              </Link>
            ))}</div> : <Empty title="Belum ada penawaran" icon="tag" />}
          </section>
        </div>

        <div className="stack">
          <Link to="/chat" className="card row" style={{ textDecoration: 'none', gap: 14 }}>
            <Orb size={52} glow />
            <div className="grow"><strong>Tanya Uni Bot</strong><div className="small muted">Jawaban instan 24 jam untuk kedua brand</div></div>
            <Icon name="arrow" />
          </Link>
          <section className="card">
            <div className="row between" style={{ marginBottom: 6 }}><h2 className="h3">Notifikasi terbaru</h2><Link to="/notifikasi" className="small muted">Lihat semua</Link></div>
            {notifikasi.length ? <div className="list">{notifikasi.map((n) => (
              <Link key={n.id} to={n.tautan || '/notifikasi'} className="item" style={{ alignItems: 'flex-start' }}>
                <span style={{ width: 8, height: 8, borderRadius: 9, marginTop: 7, background: n.dibacaPada ? 'transparent' : 'var(--ember)', flexShrink: 0 }} />
                <div className="grow"><div style={{ fontWeight: 600, fontSize: 13.5 }}>{n.judul}</div><div className="tiny muted">{relatif(n.dibuatPada)}</div></div>
              </Link>
            ))}</div> : <p className="small muted">Belum ada notifikasi.</p>}
          </section>
          <section className="card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Riwayat poin</h2>
            <div className="list">{riwayatPoin.map((r) => (
              <div key={r.id} className="item"><div className="grow"><div className="small" style={{ fontWeight: 500 }}>{r.keterangan || L.sumber[r.sumber]}</div><div className="tiny muted">{tgl(r.dibuatPada)}</div></div><strong style={{ color: r.jumlah > 0 ? 'var(--ok)' : 'var(--bad)' }}>{r.jumlah > 0 ? '+' : ''}{angka(r.jumlah)}</strong></div>
            ))}</div>
          </section>
          <section className="card">
            <p className="kicker">Ajak teman</p>
            <div className="row between"><span className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{p.kodeReferral}</span><Salin teks={`${location.origin}/daftar?ref=${p.kodeReferral}`} /></div>
            <p className="small muted" style={{ margin: '6px 0 0' }}>Kamu dan temanmu masing-masing dapat 50 poin setelah transaksi pertamanya.</p>
          </section>
        </div>
      </div>
    </CustomerShell>
  );
}
