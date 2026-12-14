import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tierFor, poinTransaksi, statusAktivitas, segmenFor, PRIORITAS_KATEGORI, naikSatu } from '../src/services/rules.js';
import { DEFAULTS, validateSetting } from '../src/lib/settings.js';
import { normalizeWa, maskEmail } from '../src/lib/util.js';

const s = Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, v.nilai]));
const DAY = 864e5;
const now = new Date('2026-12-14T05:00:00Z');
const lalu = (h) => new Date(now - h * DAY);

test('BR-10: batas tier dari total poin terkumpul', () => {
  assert.equal(tierFor(0, s), 'BRONZE');
  assert.equal(tierFor(499, s), 'BRONZE');
  assert.equal(tierFor(500, s), 'SILVER');
  assert.equal(tierFor(1499, s), 'SILVER');
  assert.equal(tierFor(1500, s), 'GOLD');
});

test('BR-09 & BR-15: poin = floor(nilai × pengali ÷ 1000)', () => {
  assert.equal(poinTransaksi(185000, 'BRONZE', s), 185);
  assert.equal(poinTransaksi(185000, 'SILVER', s), 231);
  assert.equal(poinTransaksi(185000, 'GOLD', s), 277);
  assert.equal(poinTransaksi(999, 'GOLD', s), 1);
});

test('BR-03–BR-05: status aktivitas', () => {
  assert.equal(statusAktivitas(null, now, s), 'BELUM_BERTRANSAKSI');
  assert.equal(statusAktivitas(lalu(60), now, s), 'AKTIF');
  assert.equal(statusAktivitas(lalu(61), now, s), 'MULAI_PASIF');
  assert.equal(statusAktivitas(lalu(120), now, s), 'MULAI_PASIF');
  assert.equal(statusAktivitas(lalu(121), now, s), 'TIDAK_AKTIF');
});

test('urutan segmen: Prospek, Tidak aktif, Berisiko, Baru, Loyal, Reguler', () => {
  assert.equal(segmenFor({ status: 'BELUM_BERTRANSAKSI', jumlahTransaksi: 0, tanggalDaftar: lalu(5) }, now, s), 'PROSPEK');
  assert.equal(segmenFor({ status: 'TIDAK_AKTIF', jumlahTransaksi: 9, tanggalDaftar: lalu(400) }, now, s), 'TIDAK_AKTIF');
  assert.equal(segmenFor({ status: 'MULAI_PASIF', jumlahTransaksi: 5, tanggalDaftar: lalu(300) }, now, s), 'BERISIKO');
  assert.equal(segmenFor({ status: 'AKTIF', jumlahTransaksi: 1, tanggalDaftar: lalu(30) }, now, s), 'BARU');
  assert.equal(segmenFor({ status: 'AKTIF', jumlahTransaksi: 1, tanggalDaftar: lalu(31) }, now, s), 'REGULER');
  assert.equal(segmenFor({ status: 'AKTIF', jumlahTransaksi: 3, tanggalDaftar: lalu(90) }, now, s), 'LOYAL');
  assert.equal(segmenFor({ status: 'AKTIF', jumlahTransaksi: 2, tanggalDaftar: lalu(90) }, now, s), 'REGULER');
});

test('BR-28: prioritas awal dari kategori, naik satu bila mendesak', () => {
  assert.equal(PRIORITAS_KATEGORI.PRODUK_RUSAK, 'TINGGI');
  assert.equal(PRIORITAS_KATEGORI.PESANAN, 'SEDANG');
  assert.equal(PRIORITAS_KATEGORI.POIN_AKUN, 'RENDAH');
  assert.equal(naikSatu('RENDAH'), 'SEDANG');
  assert.equal(naikSatu('SEDANG'), 'TINGGI');
  assert.equal(naikSatu('TINGGI'), 'TINGGI');
});

test('validasi pengaturan', () => {
  assert.equal(validateSetting('BR-01', 24), null);
  assert.ok(validateSetting('BR-01', 0));
  assert.ok(validateSetting('BR-10', { SILVER: 2000, GOLD: 1500 }));
  assert.ok(validateSetting('BR-15', { BRONZE: 2, SILVER: 1, GOLD: 1.5 }));
  assert.ok(validateSetting('XX', 1));
});

test('normalisasi WhatsApp dan penyamaran email', () => {
  assert.equal(normalizeWa('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWa('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWa('12'), null);
  assert.equal(maskEmail('rina.kartika@gmail.com'), 'r***a@gmail.com');
});

import { deteksiBrand } from '../src/lib/llm.js';
test('Uni Bot mengenali brand dari isi pesan', () => {
  assert.equal(deteksiBrand('Berapa harga sewa photobooth 3 jam?'), 'UNI_SMILES');
  assert.equal(deteksiBrand('Crew datang terlambat ke acara wisuda'), 'UNI_SMILES');
  assert.equal(deteksiBrand('Mug custom saya pecah'), 'UNI_GIFT_STUDIO');
  assert.equal(deteksiBrand('Berapa lama pengiriman hampers?'), 'UNI_GIFT_STUDIO');
  assert.equal(deteksiBrand('Pesanan saya bermasalah'), null);
});
