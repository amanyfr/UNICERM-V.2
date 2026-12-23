import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LapisanKertas } from '../../components/Kertas.jsx';
import Icon from '../../components/Icon.jsx';
import { L, inisial, jam, sisaWaktu, tgl } from '../../format.js';

// Beranda staf (Admin dan CS): tiket paling mendesak, statistik 30 hari, antrean,
// sorotan otomatis, tindak lanjut, dan pencarian tiket cepat.

export const sapaan = () => {
  const h = new Date(Date.now() + 7 * 3600e3).getUTCHours();
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
};

// Sisa waktu singkat untuk baris antrean, mis. "3 jam lagi" atau "lewat 2 jam".
const singkat = (batas) => {
  const m = Math.round((new Date(batas) - Date.now()) / 60000), a = Math.abs(m);
  const t = a < 60 ? `${a} menit` : a < 1440 ? `${Math.floor(a / 60)} jam` : `${Math.floor(a / 1440)} hari`;
  return m <= 0 ? `lewat ${t}` : `${t} lagi`;
};

export const namaSapa = (n = '') => { const d = n.split(' ')[0]; return d.length <= 2 ? n : d; };

export const ringkasSapaan = (d) => d && `Ada ${d.aktif} tiket aktif · ${d.mendesak} perlu dibalas kurang dari 6 jam · ${d.tindakLanjut} tindak lanjut menunggu`;

function Delta({ v, satuan = '%', balik }) {
  if (v == null) return null;
  const baik = balik ? v <= 0 : v >= 0;
  return <span className={`bs-delta${baik ? '' : ' turun'}`}>{v > 0 ? '+' : ''}{v}{satuan}</span>;
}

function KartuStat({ ikon, nilai, satuan, label, delta, deltaSatuan }) {
  return (
    <div className="card bs-stat">
      <div className="row between"><span className="bs-ikon"><Icon name={ikon} size={16} /></span><Delta v={delta} satuan={deltaSatuan} /></div>
      <div className="bs-angka">{nilai ?? '–'}{nilai != null && satuan && <small>{satuan}</small>}</div>
      <span className="bs-label">{label}</span>
    </div>
  );
}

function Orang({ nama }) {
  if (!nama) return <span className="bs-orang kosong" title="Belum ada penangan"><Icon name="user" size={13} /></span>;
  return <span className="bs-orang" title={nama}>{inisial(nama)}</span>;
}

function Utama({ t, base }) {
  if (!t) return (
    <section className="card bs-utama kosong">
      <LapisanKertas arah="pojok" depan="#FBF6EA" className="kertas pojok" />
      <span className="bs-chip"><Icon name="check" size={13} />Semua beres</span>
      <h2>Tidak ada tiket aktif</h2>
      <p>Tiket baru dari Uni Bot dan kanal lain akan muncul di sini.</p>
    </section>
  );
  const s = sisaWaktu(t.batasWaktu);
  return (
    <section className="card bs-utama">
      <LapisanKertas arah="pojok" depan="#FBF6EA" className="kertas pojok" />
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className={`bs-chip${s.kritis ? ' kritis' : ''}`}><Icon name="clock" size={13} />Paling mendesak · {s.teks}</span>
        <span className="bs-chip gelap"><Icon name={t.dariUniBot ? 'bot' : 'ticket'} size={13} />{t.dariUniBot ? 'Dari Uni Bot' : L.kanal[t.kanal]}</span>
      </div>
      <h2>{t.judul}</h2>
      <div className="bs-meta">
        <span><Icon name="ticket" size={14} />{t.nomor}</span>
        <span><Icon name="tag" size={14} />{t.kategori}</span>
        <span><Icon name="gift" size={14} />{L.brand[t.brand]}</span>
        {t.tereskalasi && <span className="badge bad">Tereskalasi</span>}
      </div>
      <div className="bs-utama-bawah">
        <div className="row" style={{ gap: 10 }}>
          <span className="bs-orang besar" title={t.kontak}>{inisial(t.kontak)}</span>
          <div><strong>{t.kontak}</strong><span>{t.penangan ? `Ditangani ${t.penangan}` : 'Belum diambil CS'} · {t.pesan} pesan</span></div>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <Link to={`${base}/tiket/${t.id}`} className="btn btn-glass"><Icon name="note" size={15} />Lihat percakapan</Link>
          <Link to={`${base}/tiket/${t.id}`} className="btn btn-yellow"><Icon name="send" size={15} />{t.penangan ? 'Balas sekarang' : 'Ambil tiket'}</Link>
        </div>
      </div>
    </section>
  );
}

function Antrean({ list, base, daftar }) {
  return (
    <section className="card bs-kartu">
      <div className="row between" style={{ marginBottom: 14 }}>
        <h2 className="h3">Antrean tiket</h2>
        <span className="bs-tanggal"><Icon name="clock" size={14} />{tgl(new Date(), { weekday: 'short', year: undefined })}</span>
      </div>
      {list.length === 0 ? <p className="muted small">Tidak ada tiket aktif.</p> : (
        <div className="bs-antrean">
          {list.map((t, i) => {
            const s = sisaWaktu(t.batasWaktu);
            return (
              <Link key={t.id} to={`${base}/tiket/${t.id}`} className={`bs-baris${i === 0 ? ' pertama' : ''}`}>
                <div className="bs-jam"><strong>{jam(t.batasWaktu)}</strong><span className={s.kritis ? 'kritis' : ''}>{singkat(t.batasWaktu)}</span></div>
                <span className={`bs-garis p-${t.prioritas.toLowerCase()}`} aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}><strong>{t.judul}</strong><span>{t.kontak} · {L.brand[t.brand]} · {L.kanal[t.kanal]}</span></div>
                <Orang nama={t.penangan} />
                <span className="bs-status">{t.tereskalasi ? 'Eskalasi' : L.tiket[t.status]}</span>
              </Link>
            );
          })}
        </div>
      )}
      <Link to={daftar} className="bs-tautan">Buka semua antrean<Icon name="arrow" size={14} /></Link>
    </section>
  );
}

function Sorotan({ list }) {
  return (
    <section className="card bs-kartu">
      <div className="row between" style={{ marginBottom: 6 }}><h2 className="h3">Sorotan</h2><span className="bs-pil">30 hari terakhir</span></div>
      {list.length === 0 ? <p className="muted small">Belum ada sorotan.</p> : list.map((x, i) => (
        <div className="bs-sorot" key={i}><span className={`bs-ikon w${i}`}><Icon name={x.ikon} size={14} /></span><p>{x.teks}</p></div>
      ))}
      <a href="#analitik" className="bs-tautan">Lihat analitik lengkap<Icon name="arrow" size={14} /></a>
    </section>
  );
}

function Tindak({ list }) {
  return (
    <section className="card bs-kartu">
      <div className="row between" style={{ marginBottom: 6 }}><h2 className="h3">Tindak lanjut</h2>{list.length > 0 && <span className="bs-pil merah">{list.length} menunggu</span>}</div>
      {list.length === 0 ? <p className="muted small">Tidak ada yang perlu ditindaklanjuti.</p> : list.map((x, i) => (
        <Link to={x.ke} className="bs-tindak" key={i}>
          <span className={`bs-centang ${x.nada}`} aria-hidden="true" />
          <span className="grow">{x.teks}</span>
          <span className={`bs-pil kecil ${x.nada}`}>{x.label}</span>
          {x.orang && <Orang nama={x.orang} />}
        </Link>
      ))}
    </section>
  );
}

function CariCepat({ admin }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const daftar = admin ? '/admin/tiket' : '/cs';
  const chips = admin
    ? [['Tiket tereskalasi', '?eskalasi=1'], ['Prioritas tinggi', '?prioritas=TINGGI&eskalasi=']]
    : [['Tiket saya', '?saya=1'], ['Prioritas tinggi', '?prioritas=TINGGI']];
  return (
    <section className="bs-cari">
      <div className="row wrap" style={{ gap: 8 }}>{chips.map(([l, p]) => <Link key={l} to={daftar + p} className="bs-saran">{l}</Link>)}</div>
      <form className="bs-cari-isi" onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav(`${daftar}?cari=${encodeURIComponent(q.trim())}`); }}>
        <span className="bs-cari-ikon"><Icon name="search" size={15} /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nomor tiket, judul, atau nama customer…" aria-label="Cari tiket" />
        <button className="bs-kirim" aria-label="Cari"><Icon name="arrow" size={15} /></button>
      </form>
    </section>
  );
}

export default function BerandaStaf({ d, admin }) {
  const base = admin ? '/admin' : '/cs';
  const st = d.statistik;
  return (
    <div className="bs-grid">
      <div className="bs-kiri">
        <Utama t={d.utama} base={base} />
        <div className="bs-stat3">
          <KartuStat ikon="check" nilai={st.selesai.nilai} label="Tiket selesai, 30 hari terakhir" delta={st.selesai.selisih} />
          <KartuStat ikon="clock" nilai={st.tepat.nilai} satuan="%" label="Selesai tepat waktu (≤ 24 jam)" delta={st.tepat.selisih} deltaSatuan=" poin" />
          <KartuStat ikon="bot" nilai={st.ai.nilai} satuan="%" label="Keluhan selesai oleh Uni Bot" delta={st.ai.selisih} deltaSatuan=" poin" />
        </div>
        <Antrean list={d.antrean} base={base} daftar={admin ? '/admin/tiket' : '/cs'} />
      </div>
      <div className="bs-kanan">
        <Sorotan list={d.sorotan} />
        <Tindak list={d.tindak} />
        <CariCepat admin={admin} />
      </div>
    </div>
  );
}
