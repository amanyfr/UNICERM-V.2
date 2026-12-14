export const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const angka = (n) => Number(n || 0).toLocaleString('id-ID');
export const tgl = (d, opt = {}) => d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta', ...opt }) : '—';
export const tglJam = (d) => d ? new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '—';
export const jam = (d) => d ? new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '';
export function relatif(d) {
  if (!d) return '';
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} hari lalu`;
  return tgl(d);
}
export function sisaWaktu(batas) {
  const m = Math.round((new Date(batas) - Date.now()) / 60000);
  if (m <= 0) return { teks: `Lewat ${Math.abs(m) >= 60 ? Math.floor(Math.abs(m) / 60) + ' jam' : Math.abs(m) + ' menit'}`, kritis: true };
  if (m < 60) return { teks: `${m} menit lagi`, kritis: true };
  const h = Math.floor(m / 60);
  return { teks: `${h} jam ${m % 60} menit lagi`, kritis: h < 4 };
}
export const inisial = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';

export const L = {
  brand: { UNI_SMILES: 'Uni-Smiles', UNI_GIFT_STUDIO: 'Uni Gift Studio', SEMUA: 'Semua brand' },
  kanal: { WEBSITE: 'Website', WHATSAPP: 'WhatsApp', SHOPEE: 'Shopee', TIKTOK_SHOP: 'TikTok Shop' },
  tier: { BRONZE: 'Bronze', SILVER: 'Silver', GOLD: 'Gold' },
  segmen: { PROSPEK: 'Prospek', TIDAK_AKTIF: 'Tidak aktif', BERISIKO: 'Berisiko', BARU: 'Baru', LOYAL: 'Loyal', REGULER: 'Reguler' },
  status: { BELUM_BERTRANSAKSI: 'Belum bertransaksi', AKTIF: 'Aktif', MULAI_PASIF: 'Mulai pasif', TIDAK_AKTIF: 'Tidak aktif' },
  tiket: { BARU: 'Baru', DIPROSES: 'Diproses', SELESAI: 'Selesai' },
  prioritas: { TINGGI: 'Tinggi', SEDANG: 'Sedang', RENDAH: 'Rendah' },
  kategori: { PRODUK_RUSAK: 'Produk rusak atau salah kirim', PEMBAYARAN: 'Pembayaran dan refund', PHOTOBOOTH: 'Jadwal atau layanan photobooth', PESANAN: 'Pesanan dan pengiriman', LAINNYA: 'Lainnya', POIN_AKUN: 'Poin, akun, dan promo' },
  sumber: { TRANSAKSI: 'Transaksi', SELAMAT_DATANG: 'Selamat datang', REFERRAL: 'Referral', CAMPAIGN: 'Campaign', PENUKARAN: 'Penukaran', PENGEMBALIAN: 'Pengembalian', PEMBATALAN: 'Pembatalan' },
  penawaran: { DISKON: 'Diskon', BONUS_UPGRADE: 'Bonus / upgrade', POIN_EKSTRA: 'Poin ekstra', LINTAS_BRAND: 'Lintas brand' },
  penukaran: { AKTIF: 'Aktif', DIPAKAI: 'Dipakai', KEDALUWARSA: 'Kedaluwarsa', DIBATALKAN: 'Dibatalkan' },
  klaim: { MENUNGGU: 'Menunggu impor', BERHASIL: 'Berhasil', GAGAL: 'Gagal' },
  lead: { BARU: 'Baru', DIHUBUNGI: 'Dihubungi', MENJADI_CUSTOMER: 'Menjadi customer' },
  campaign: { DRAFT: 'Draf', DISETUJUI: 'Disetujui', TERKIRIM: 'Terkirim' },
};
