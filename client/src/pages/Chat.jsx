import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { CustomerShell, Blobs } from '../components/Shells.jsx';
import { BannerKertas } from '../components/Kertas.jsx';
import Orb from '../components/Orb.jsx';
import Icon, { Aster } from '../components/Icon.jsx';
import { Field, useToast } from '../components/ui.jsx';
import { jam, L, sisaWaktu } from '../format.js';

// Satu Uni Bot untuk Uni-Smiles dan Uni Gift Studio; brand dikenali dari pertanyaan.
const TOPIK = ['Berapa harga sewa photobooth?', 'Berapa harga hampers?', 'Bisa custom nama di mug?', 'Area layanan photobooth di mana saja?', 'Berapa lama pengiriman?', 'Ada kendala dengan pesanan'];
const BRAND_KECIL = { UNI_SMILES: 'Uni-Smiles', UNI_GIFT_STUDIO: 'Uni Gift Studio' };
const MAKS = 500;

function KartuTiket({ d }) {
  const s = sisaWaktu(d.batasWaktu);
  return (
    <div className="card tight" style={{ marginTop: 10, background: '#fff' }}>
      <div className="row between"><span className="badge dark mono">{d.nomor}</span><span className={`badge ${d.prioritas === 'TINGGI' ? 'bad' : 'warn'}`}>Prioritas {L.prioritas[d.prioritas]?.toLowerCase()}</span></div>
      <p className="h3" style={{ margin: '10px 0 4px' }}>{d.judul}</p>
      <p className="small muted" style={{ margin: 0 }}>{d.nomorPesanan ? `Pesanan ${d.nomorPesanan} · ` : ''}Dibalas paling lambat {s.teks}{d.emailTersamar ? ` · info dikirim ke ${d.emailTersamar}` : ''}</p>
    </div>
  );
}

function FormKontak({ onDone }) {
  const [f, setF] = useState({ nama: '', kontak: '' });
  const [err, setErr] = useState('');
  return (
    <form className="card tight col" style={{ marginTop: 10, background: '#fff', gap: 10 }} onSubmit={async (e) => {
      e.preventDefault(); setErr('');
      try { onDone((await api.post('/chat/kontak', f)).pesan); } catch (e2) { setErr(e2.message); }
    }}>
      <Field label="Nama"><input className="input" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required /></Field>
      <Field label="Email atau nomor WhatsApp"><input className="input" value={f.kontak} onChange={(e) => setF({ ...f, kontak: e.target.value })} required /></Field>
      {err && <div className="err">{err}</div>}
      <button className="btn btn-dark btn-sm">Kirim ke CS</button>
    </form>
  );
}
function FormLead({ brand, minat, onDone }) {
  const [f, setF] = useState({ nama: '', kontak: '' });
  const [tutup, setTutup] = useState(false);
  if (tutup) return null;
  return (
    <form className="card tight col" style={{ marginTop: 10, background: '#fff', gap: 10 }} onSubmit={async (e) => { e.preventDefault(); onDone((await api.post('/chat/lead', { ...f, brand, minat })).pesan); setTutup(true); }}>
      <div className="row wrap" style={{ gap: 8 }}>
        <input className="input grow" style={{ minWidth: 140 }} placeholder="Nama" aria-label="Nama" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required />
        <input className="input grow" style={{ minWidth: 160 }} placeholder="Email / WhatsApp" aria-label="Email atau WhatsApp" value={f.kontak} onChange={(e) => setF({ ...f, kontak: e.target.value })} required />
      </div>
      <div className="row"><button className="btn btn-dark btn-sm">Hubungi saya</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setTutup(true)}>Nanti saja</button></div>
    </form>
  );
}

export default function Chat() {
  const { user } = useAuth();
  const customer = user?.kind === 'customer';
  const toast = useToast();
  const [params] = useSearchParams();
  const source = params.get('source') || undefined; // penanda website asal (FR-B1)
  const [pesan, setPesan] = useState([]);
  const [teks, setTeks] = useState('');
  const [busy, setBusy] = useState(false);
  const [konteks, setKonteks] = useState(null);
  const bawah = useRef();
  const inputRef = useRef();

  useEffect(() => { api.get('/chat/sesi').then((r) => setPesan(r.pesan)).catch(() => setPesan([])); }, []);
  useEffect(() => { if (customer) api.get('/chat/konteks').then(setKonteks).catch(() => {}); }, [customer]);
  useEffect(() => { bawah.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [pesan, busy]);

  const tambah = (list) => setPesan((p) => [...p, ...list]);
  const kirim = async (isi) => {
    isi = (isi ?? teks).trim();
    if (!isi || busy) return;
    setTeks(''); setBusy(true);
    const sementara = { id: 'tmp' + Date.now(), pengirim: 'CUSTOMER', isi, waktu: new Date().toISOString() };
    setPesan((p) => [...p, sementara]);
    try {
      const r = await api.post('/chat/pesan', { isi, source });
      setPesan((p) => [...p.filter((x) => x.id !== sementara.id), ...r.pesan]);
    } catch (e) { setPesan((p) => p.filter((x) => x.id !== sementara.id)); setTeks(isi); toast(e.message, 'bad'); }
    finally { setBusy(false); inputRef.current?.focus(); }
  };
  const aksi = async (fn) => { setBusy(true); try { await fn(); } catch (e) { toast(e.message, 'bad'); } finally { setBusy(false); } };
  const umpan = (p, nilai) => aksi(async () => { const r = await api.post('/chat/umpan-balik', { pesanId: p.id, nilai }); setPesan((l) => l.map((x) => (x.id === p.id ? { ...x, umpanBalik: r.umpanBalik } : x))); });
  const ulang = (p) => aksi(async () => { const r = await api.post('/chat/jawab-ulang', { pesanId: p.id }); setPesan((l) => l.map((x) => (x.id === p.id ? r.pesan : x))); });
  const baru = () => aksi(async () => { await api.post('/chat/baru', {}); setPesan([]); });
  const nama = customer ? user.nama.split(' ')[0] : null;
  const terakhirId = [...pesan].reverse().find((p) => p.pengirim === 'AI')?.id;

  const isi = (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: customer ? 'calc(100vh - 140px)' : 'calc(100vh - 100px)', maxWidth: 820, margin: '0 auto', width: '100%' }}>
      <div style={{ height: 14 }} />

      {pesan.length === 0 ? (
        <div className="ch-sambut">
          <BannerKertas depan="#FFFFFF" className="ch-banner">
            <div className="ch-banner-isi">
              <Orb size={84} glow />
              <div>
                <h1>{nama ? `Hai, ${nama}` : 'Hai, aku Uni Bot'}</h1>
                <p>Satu asisten untuk photobooth dan kado. Tanya apa saja, aku kenali brand-nya otomatis.</p>
              </div>
            </div>
          </BannerKertas>
          <div className="ch-sambut-isi">
          <div className="row wrap" style={{ justifyContent: 'center', gap: 8 }}>
            <span className="brand-pill"><i style={{ background: 'var(--amber)' }} />Uni-Smiles · Photobooth</span>
            <span className="brand-pill"><i style={{ background: '#E07A3F' }} />Uni Gift Studio · Kado & hampers</span>
          </div>
          {konteks?.tiketAktif && (
            <Link to={`/tiket/${konteks.tiketAktif.id}`} className="badge" style={{ height: 32, padding: '0 14px', background: 'rgba(255,255,255,.75)', textDecoration: 'none' }}>
              <Icon name="ticket" size={14} />{konteks.tiketAktif.nomor} sedang {konteks.tiketAktif.status === 'BARU' ? 'menunggu' : 'diproses'} CS · {L.tier[konteks.customer.tier]} · {konteks.customer.saldoPoin} poin
            </Link>
          )}
          <div className="row wrap" style={{ justifyContent: 'center', gap: 8, maxWidth: 560 }}>
            {TOPIK.map((t) => <button key={t} className="chip" onClick={() => kirim(t)}>{t}</button>)}
          </div>
          </div>
        </div>
      ) : (
        <div className="ch-percakapan">
        <BannerKertas depan="#FFFFFF" className="ch-bar">
          <div className="ch-bar-isi">
            <Orb size={40} thinking={busy} />
            <div className="grow"><strong>Uni Bot</strong><span>Uni-Smiles · Uni Gift Studio</span></div>
            <button className="btn btn-glass btn-sm" onClick={baru}><Icon name="refresh" size={15} />Chat baru</button>
          </div>
        </BannerKertas>
        <div className="col" style={{ flex: 1, gap: 14, padding: '6px 22px 24px' }} aria-live="polite">
          {pesan.map((p) => p.pengirim === 'CUSTOMER' ? (
            <div key={p.id} className="bubble-me">{p.isi}</div>
          ) : (
            <div key={p.id} className="row top" style={{ gap: 10, maxWidth: '92%' }}>
              <Orb size={30} />
              <div style={{ minWidth: 0 }}>
                <div className="bubble-bot">{p.isi}</div>
                {p.data?.type === 'ticket' && <KartuTiket d={p.data} />}
                {p.data?.type === 'ticket' && customer && <Link to={`/tiket/${p.data.id}`} className="btn btn-light btn-sm" style={{ marginTop: 8 }}>Pantau di Tiket saya<Icon name="arrow" size={14} /></Link>}
                {p.data?.type === 'choice' && p.id === terakhirId && <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>{p.data.pilihan.map((c) => <button key={c.nilai} className="chip" disabled={busy} onClick={() => aksi(async () => tambah((await api.post('/chat/pilih', { nilai: c.nilai })).pesan))}>{c.label}</button>)}</div>}
                {p.data?.type === 'contact_form' && p.id === terakhirId && <FormKontak onDone={tambah} />}
                {p.data?.type === 'lead_form' && p.id === terakhirId && <FormLead brand={p.data.brand} minat={p.data.minat} onDone={tambah} />}
                {p.data?.type === 'offer_ticket' && p.id === terakhirId && <button className="chip" style={{ marginTop: 10 }} disabled={busy} onClick={() => aksi(async () => tambah((await api.post('/chat/tiket', {})).pesan))}><Icon name="ticket" size={14} />Hubungkan ke CS</button>}
                <div className="row" style={{ gap: 2, marginTop: 4 }}>
                  <span className="tiny muted" style={{ marginRight: 6 }}>{jam(p.waktu)}{p.data?.brand ? ` · ${BRAND_KECIL[p.data.brand]}` : ''}</span>
                  {!p.data?.type?.match(/ticket|contact_form/) && <>
                    <button className="fb-btn" aria-label="Jawaban membantu" aria-pressed={p.umpanBalik === 'SUKA'} onClick={() => umpan(p, 'SUKA')}><Icon name="up" size={15} /></button>
                    <button className="fb-btn" aria-label="Jawaban kurang membantu" aria-pressed={p.umpanBalik === 'TIDAK_SUKA'} onClick={() => umpan(p, 'TIDAK_SUKA')}><Icon name="down" size={15} /></button>
                    {p.id === terakhirId && !p.data?.type && <button className="fb-btn" aria-label="Jawab ulang" onClick={() => ulang(p)}><Icon name="refresh" size={15} /></button>}
                  </>}
                </div>
              </div>
            </div>
          ))}
          {busy && <div className="row" style={{ gap: 10 }}><Orb size={30} thinking /><div className="bubble-bot typing" aria-label="Uni Bot sedang mengetik"><i /><i /><i /></div></div>}
          <div ref={bawah} />
        </div>
        </div>
      )}

      <div style={{ position: 'sticky', bottom: customer ? 86 : 16, paddingTop: 8 }}>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); kirim(); }}>
          <textarea ref={inputRef} rows={1} value={teks} maxLength={MAKS} placeholder="Tanya soal photobooth atau kado…" aria-label="Pesan untuk Uni Bot"
            onChange={(e) => setTeks(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kirim(); } }} />
          {teks.length > MAKS - 80 && <span className="tiny muted" style={{ alignSelf: 'center' }}>{teks.length}/{MAKS}</span>}
          <button className="btn btn-dark" style={{ width: 44, height: 44, minHeight: 44, padding: 0 }} aria-label="Kirim" disabled={!teks.trim() || busy}><Icon name="send" size={17} /></button>
        </form>
        <p className="tiny muted" style={{ textAlign: 'center', margin: '8px 0 0' }}>Uni Bot bisa keliru. Keluhan yang belum selesai akan diteruskan ke CS.</p>
      </div>
    </div>
  );

  if (customer) return <CustomerShell bare>{isi}</CustomerShell>;
  return (
    <div className="cream-bg">
      <Blobs />
      <div className="c-shell" style={{ paddingBottom: 24 }}>
        <header className="c-top">
          <span className="c-brand"><Aster /><span className="wordmark">UNICeRM</span></span>
          <div className="row" style={{ gap: 8 }}>
            <Link to="/masuk" className="btn btn-light btn-sm">Masuk</Link>
            <Link to="/daftar" className="btn btn-dark btn-sm">Daftar</Link>
          </div>
        </header>
        {isi}
      </div>
    </div>
  );
}
