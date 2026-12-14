// Fungsi murni aturan bisnis (mudah diuji): BR-03–BR-07, BR-09, BR-10, BR-15, BR-28.
import { DAY } from '../lib/time.js';

export function tierFor(total, s) {
  const b = s['BR-10'];
  if (total >= b.GOLD) return 'GOLD';
  if (total >= b.SILVER) return 'SILVER';
  return 'BRONZE';
}

export function poinTransaksi(nilai, tier, s) {
  return Math.floor((nilai * s['BR-15'][tier]) / s['BR-09']);
}

export function statusAktivitas(transaksiTerakhirPada, now, s) {
  if (!transaksiTerakhirPada) return 'BELUM_BERTRANSAKSI';
  const hari = Math.floor((now - new Date(transaksiTerakhirPada)) / DAY);
  if (hari <= s['BR-03']) return 'AKTIF';
  if (hari <= s['BR-05']) return 'MULAI_PASIF';
  return 'TIDAK_AKTIF';
}

// Urutan pemeriksaan segmen (PRD 5): Prospek, Tidak aktif, Berisiko, Baru, Loyal, Reguler.
export function segmenFor({ status, jumlahTransaksi, tanggalDaftar }, now, s) {
  if (status === 'BELUM_BERTRANSAKSI') return 'PROSPEK';
  if (status === 'TIDAK_AKTIF') return 'TIDAK_AKTIF';
  if (status === 'MULAI_PASIF') return 'BERISIKO';
  const umurAkun = Math.floor((now - new Date(tanggalDaftar)) / DAY);
  if (umurAkun <= s['BR-06'] && jumlahTransaksi === 1) return 'BARU';
  if (jumlahTransaksi >= s['BR-07']) return 'LOYAL';
  return 'REGULER';
}

// BR-28: kategori → prioritas awal.
export const PRIORITAS_KATEGORI = {
  PRODUK_RUSAK: 'TINGGI', PEMBAYARAN: 'TINGGI', PHOTOBOOTH: 'TINGGI',
  PESANAN: 'SEDANG', LAINNYA: 'SEDANG', POIN_AKUN: 'RENDAH',
};
export const KATEGORI_LABEL = {
  PRODUK_RUSAK: 'Produk rusak atau salah kirim', PEMBAYARAN: 'Pembayaran dan refund', PHOTOBOOTH: 'Jadwal atau layanan photobooth',
  PESANAN: 'Pesanan dan pengiriman', LAINNYA: 'Lainnya', POIN_AKUN: 'Poin, akun, dan promo',
};
export function naikSatu(p) { return p === 'RENDAH' ? 'SEDANG' : 'TINGGI'; }
export const PRIORITAS_RANK = { TINGGI: 0, SEDANG: 1, RENDAH: 2 };
