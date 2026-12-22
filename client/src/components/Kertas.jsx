import { useId } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Icon.jsx';

// Bahasa visual bersama UNICeRM: lapisan kertas bergelombang (amber, kuning, krem, lalu permukaan)
// di atas foto charcoal, plus logo besar yang dikaburkan di latar.

const WARNA = ['#E2A44A', '#F9D02C', '#F7E8C6'];

const BENTUK = {
  // Gelombang dari kiri ke bawah, dipakai di kartu Masuk/Daftar.
  kiri: { vb: '0 0 400 600', d: (k) => {
    const dx = (3 - k) * 22, dy = (3 - k) * 20, x = (v) => v + dx, y = (v) => v - dy;
    return `M0 0 H${x(122)} C${x(84)} 62 ${x(170)} 112 ${x(124)} 176 S${x(48)} 286 ${x(112)} 338 S${x(200)} 414 ${x(140)} ${y(470)} C${x(102)} ${y(508)} ${x(190)} ${y(552)} ${x(286)} ${y(532)} S400 ${y(516)} 400 ${y(516)} V600 H0 Z`;
  } },
  // Gelombang mendatar di tepi bawah banner.
  bawah: { vb: '0 0 1200 300', d: (k) => {
    const u = (3 - k) * 30;
    return `M0 ${236 - u} C200 ${170 - u} 340 ${286 - u} 560 ${232 - u} S900 ${140 - u} 1060 ${212 - u} S1200 ${250 - u} 1200 ${226 - u} V300 H0 Z`;
  } },
  // Lengkung di pojok kanan bawah kartu gelap.
  pojok: { vb: '0 0 400 300', d: (k) => {
    const d = (3 - k) * 24;
    return `M400 ${118 - d} C${352 - d} ${130 - d} ${372 - d} ${196 - d} ${310 - d} ${214 - d} S${214 - d} ${236 - d * 0.4} ${186 - d} 300 H400 Z`;
  } },
};

export function LapisanKertas({ arah = 'kiri', depan = '#FFFFFF', className = 'kertas' }) {
  const id = useId().replace(/:/g, '');
  const b = BENTUK[arah];
  return (
    <svg className={className} viewBox={b.vb} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id={`bayang-${id}`} x="-10%" y="-10%" width="130%" height="130%">
          <feDropShadow dx={arah === 'bawah' ? 0 : 7} dy={arah === 'bawah' ? -5 : 6} stdDeviation="7" floodColor="#3A2A0A" floodOpacity="0.32" />
        </filter>
      </defs>
      {[...WARNA, depan].map((w, k) => <path key={k} d={b.d(k)} fill={w} filter={`url(#bayang-${id})`} />)}
    </svg>
  );
}

// Logo besar yang dikaburkan, seperti foto dengan fokus dangkal. `tetap` = ikut layar saat digulir.
export function LatarKabur({ tetap, redup }) {
  const o = redup ? 0.6 : 1;
  return (
    <div className={`latar-kabur${tetap ? ' tetap' : ''}`} aria-hidden="true">
      <i className="k1" /><i className="k2" /><i className="k3" />
      <Logo size={260} style={{ position: 'absolute', left: '-60px', top: '-40px', filter: 'blur(14px)', opacity: 0.55 * o, transform: 'rotate(-14deg)' }} />
      <Logo size={340} style={{ position: 'absolute', right: '-90px', bottom: '-110px', filter: 'blur(18px)', opacity: 0.5 * o, transform: 'rotate(12deg)' }} />
      <Logo size={120} style={{ position: 'absolute', right: '12%', top: '6%', filter: 'blur(8px)', opacity: 0.4 * o, transform: 'rotate(18deg)' }} />
    </div>
  );
}

// Kartu besar bergaya halaman Masuk: form di kiri, seni kertas di kanan (kartu kaca di ponsel).
export function KartuSeni({ children, lebar, judul = 'Satu akun untuk Uni-Smiles dan Uni Gift Studio.', teks = 'Tanya Uni Bot kapan saja, pantau tiket, dan kumpulkan poin dari setiap transaksi.', tautanMerek = '/' }) {
  return (
    <div className="ax">
      <LatarKabur />
      <main className={`ax-card${lebar ? ' daftar' : ''}`}>
        <section className="ax-form">
          <Link to={tautanMerek} className="ax-merek"><Logo size={30} /><span className="wordmark">UNICeRM</span></Link>
          {children}
        </section>
        <aside className="ax-seni" aria-hidden="true">
          <LapisanKertas arah="kiri" className="ax-lapis" />
          <div className="ax-seni-isi">
            <Logo size={64} />
            <h2>{judul}</h2>
            {teks && <p>{teks}</p>}
          </div>
        </aside>
      </main>
    </div>
  );
}

// Banner foto charcoal dengan lapisan kertas di tepi bawah.
export function BannerKertas({ depan, className = '', children }) {
  return (
    <div className={`banner-kertas ${className}`}>
      <LapisanKertas arah="bawah" depan={depan} className="banner-lapis" />
      {children}
    </div>
  );
}
