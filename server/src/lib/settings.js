import { prisma } from '../db.js';

// Nilai awal aturan bisnis BR-01–BR-27 dan BR-30 (PRD Bagian 5). Dapat diubah Admin (FR-G5).
export const DEFAULTS = {
  'BR-01': { nilai: 24, tipe: 'jam', keterangan: 'Batas waktu penyelesaian tiket sejak tercatat', min: 1, max: 168 },
  'BR-02': { nilai: 4, tipe: 'jam', keterangan: 'Eskalasi otomatis saat sisa waktu tiket kurang dari atau sama dengan', min: 1, max: 48 },
  'BR-03': { nilai: 60, tipe: 'hari', keterangan: 'Status aktif: transaksi terakhir paling lama', min: 1, max: 365 },
  'BR-05': { nilai: 120, tipe: 'hari', keterangan: 'Status tidak aktif: transaksi terakhir lebih dari (di antaranya status mulai pasif, BR-04)', min: 2, max: 730 },
  'BR-06': { nilai: 30, tipe: 'hari', keterangan: 'Segmen baru: umur akun paling lama dengan tepat 1 transaksi', min: 1, max: 365 },
  'BR-07': { nilai: 3, tipe: 'transaksi', keterangan: 'Segmen loyal: status aktif dan jumlah transaksi minimal', min: 2, max: 100 },
  'BR-08': { nilai: 14, tipe: 'hari', keterangan: 'Pengingat reaktivasi dikirim sekali setelah', min: 1, max: 60 },
  'BR-09': { nilai: 1000, tipe: 'rupiah', keterangan: 'Poin per transaksi = floor(nilai × pengali ÷ angka ini)', min: 100, max: 100000 },
  'BR-10': { nilai: { SILVER: 500, GOLD: 1500 }, tipe: 'poin', keterangan: 'Batas tier dari total poin terkumpul (Bronze mulai 0)' },
  'BR-15': { nilai: { BRONZE: 1, SILVER: 1.25, GOLD: 1.5 }, tipe: 'pengali', keterangan: 'Pengali poin per tier' },
  'BR-16': { nilai: 50, tipe: 'poin', keterangan: 'Poin selamat datang saat akun dibuat', min: 0, max: 10000 },
  'BR-17': { nilai: 50, tipe: 'poin', keterangan: 'Poin referral untuk customer baru dan pemilik kode', min: 0, max: 10000 },
  'BR-21': { nilai: 90, tipe: 'hari', keterangan: 'Masa berlaku kode penukaran', min: 1, max: 365 },
  'BR-22': { nilai: 30, tipe: 'hari', keterangan: 'Klaim tertunda menunggu impor paling lama', min: 1, max: 180 },
  'BR-24': { nilai: 30, tipe: 'hari', keterangan: 'Masa berlaku penawaran sejak dikirim', min: 1, max: 180 },
  'BR-25': { nilai: 30, tipe: 'hari', keterangan: 'Customer dianggap kembali aktif jika bertransaksi dalam', min: 1, max: 180 },
  'BR-26': { nilai: 48, tipe: 'jam', keterangan: 'Akses lebih dulu Gold: tier lain menerima penawaran setelah', min: 0, max: 336 },
  'BR-27': { nilai: { karakter: 500, pesanPerSesi: 30, pesanPer10Menit: 20, sesiMenit: 30 }, tipe: 'batas', keterangan: 'Batas Uni Bot: karakter per pesan, pesan per sesi, pesan per 10 menit, sesi ditutup setelah menit tanpa pesan' },
  'BR-30': { nilai: 14, tipe: 'hari', keterangan: 'Permintaan hapus akun diproses paling lambat', min: 1, max: 60 },
};

let cache = null;
let cachedAt = 0;

export async function getSettings() {
  if (cache && Date.now() - cachedAt < 30e3) return cache;
  const rows = await prisma.pengaturan.findMany();
  const out = {};
  for (const [k, d] of Object.entries(DEFAULTS)) out[k] = d.nilai;
  for (const r of rows) out[r.kunci] = r.nilai;
  cache = out; cachedAt = Date.now();
  return out;
}
export function clearSettingsCache() { cache = null; }

export function validateSetting(kunci, nilai) {
  const d = DEFAULTS[kunci];
  if (!d) return 'Kunci pengaturan tidak dikenal';
  if (typeof d.nilai === 'number') {
    if (typeof nilai !== 'number' || !Number.isFinite(nilai)) return 'Nilai harus angka';
    if (d.min != null && nilai < d.min) return `Minimal ${d.min}`;
    if (d.max != null && nilai > d.max) return `Maksimal ${d.max}`;
    return null;
  }
  if (typeof nilai !== 'object' || nilai === null) return 'Format nilai tidak valid';
  for (const k of Object.keys(d.nilai)) {
    if (typeof nilai[k] !== 'number' || nilai[k] < 0) return `Nilai ${k} harus angka positif`;
  }
  if (kunci === 'BR-10' && nilai.SILVER >= nilai.GOLD) return 'Batas Silver harus lebih kecil dari Gold';
  if (kunci === 'BR-15' && !(nilai.BRONZE <= nilai.SILVER && nilai.SILVER <= nilai.GOLD)) return 'Pengali harus naik dari Bronze ke Gold';
  return null;
}
