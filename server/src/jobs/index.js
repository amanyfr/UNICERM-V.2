import cron from 'node-cron';
import { prisma } from '../db.js';
import { getSettings } from '../lib/settings.js';
import { addDays, addHours, DAY } from '../lib/time.js';
import { logAktivitas, SISTEM } from '../lib/log.js';
import { notifyCustomer } from '../lib/notify.js';
import { statusAktivitas, segmenFor, tierFor } from '../services/rules.js';
import { eskalasi } from '../services/tiket.js';
import { ubahPoin, evaluasiTier, withTx } from '../services/poin.js';
import { buatPenawaran, kirimPenawaranJatuhTempo } from '../services/campaign.js';
import { config } from '../config.js';

// FR-C12, BR-02: eskalasi otomatis, tandai tiket terlambat, kirim penawaran tertunda (BR-26).
export async function jobEskalasi() {
  const s = await getSettings();
  const now = new Date();
  const kandidat = await prisma.tiket.findMany({ where: { status: { not: 'SELESAI' }, tereskalasi: false, batasWaktu: { lte: addHours(now, s['BR-02']) } } });
  let n = 0;
  for (const t of kandidat) if (await prisma.$transaction((tx) => eskalasi(tx, t, 'OTOMATIS', SISTEM))) n++;
  const lewat = await prisma.tiket.updateMany({ where: { status: { not: 'SELESAI' }, terlambat: false, batasWaktu: { lt: now } }, data: { terlambat: true } });
  const penawaran = await kirimPenawaranJatuhTempo();
  return { dieskalasi: n, terlambat: lewat.count, penawaranTerkirim: penawaran };
}

// FR-D6, FR-E2, BR-21, BR-22, BR-24: segmen & tier harian, kode dan klaim kedaluwarsa.
export async function jobHarian() {
  const s = await getSettings();
  const now = new Date();
  const customers = await prisma.customer.findMany({ where: { hapusAkunDiprosesPada: null }, include: { _count: { select: { transaksi: { where: { dibatalkanPada: null } } } } } });
  let berubah = 0;
  for (const c of customers) {
    const status = statusAktivitas(c.transaksiTerakhirPada, now, s);
    const segmen = segmenFor({ status, jumlahTransaksi: c._count.transaksi, tanggalDaftar: c.tanggalDaftar }, now, s);
    if (status !== c.statusAktivitas || segmen !== c.segmen) { await prisma.customer.update({ where: { id: c.id }, data: { statusAktivitas: status, segmen } }); berubah++; }
    if (tierFor(c.totalPoinTerkumpul, s) !== c.tier) await withTx((tx) => evaluasiTier(tx, c.id, s));
  }
  const kode = await prisma.penukaran.findMany({ where: { status: 'AKTIF', berlakuSampai: { lt: now } }, include: { benefit: true } });
  for (const p of kode) {
    await withTx(async (tx) => {
      const u = await tx.penukaran.updateMany({ where: { id: p.id, status: 'AKTIF' }, data: { status: 'KEDALUWARSA' } });
      if (!u.count) return;
      await ubahPoin(tx, p.customerId, p.poin, 'PENGEMBALIAN', p.id, `Kode ${p.kode} kedaluwarsa`);
      await notifyCustomer(p.customerId, { jenis: 'poin', judul: `Kode ${p.kode} kedaluwarsa`, isi: `${p.poin} poin dikembalikan ke saldomu.`, tautan: '/poin' }, tx);
    });
  }
  const klaim = await prisma.klaimPesanan.findMany({ where: { status: 'MENUNGGU', dibuatPada: { lt: addDays(now, -s['BR-22']) } } });
  for (const k of klaim) {
    await prisma.klaimPesanan.update({ where: { id: k.id }, data: { status: 'GAGAL', catatan: `Pesanan tidak ditemukan dalam ${s['BR-22']} hari`, diprosesPada: now } });
    await notifyCustomer(k.customerId, { jenis: 'klaim', judul: 'Klaim pesanan gagal', isi: `${k.nomorPesanan} tidak ditemukan dalam ${s['BR-22']} hari. Periksa kembali nomor pesanannya.`, tautan: '/klaim' });
  }
  const pen = await prisma.penawaran.updateMany({ where: { status: 'TERKIRIM', berlakuSampai: { lt: now } }, data: { status: 'KEDALUWARSA' } });
  return { customer: customers.length, segmenBerubah: berubah, kodeKedaluwarsa: kode.length, klaimGagal: klaim.length, penawaranKedaluwarsa: pen.count };
}

// FR-F6, FR-F7, BR-08: reaktivasi otomatis dan pengingat sekali.
export async function jobReaktivasi() {
  const s = await getSettings();
  const now = new Date();
  const templat = await prisma.campaign.findMany({ where: { jenis: 'REAKTIVASI', status: 'DISETUJUI' } });
  let dikirim = 0;
  for (const t of templat) {
    const sudah = await prisma.penawaran.findMany({ where: { campaign: { jenis: 'REAKTIVASI' }, OR: [{ status: 'TERKIRIM' }, { dikirimPada: { gte: addDays(now, -s['BR-24']) } }] }, select: { customerId: true } });
    const kecuali = [...new Set(sudah.map((x) => x.customerId))];
    const target = await prisma.customer.findMany({ where: { hapusAkunDiprosesPada: null, segmen: { in: t.segmenTarget }, id: { notIn: kecuali } }, select: { id: true, tier: true } });
    if (target.length) dikirim += await buatPenawaran(t, target);
  }
  const ingat = await prisma.penawaran.findMany({
    where: { campaign: { jenis: 'REAKTIVASI' }, status: 'TERKIRIM', pengingatDikirimPada: null, dikirimPada: { lte: addDays(now, -s['BR-08']) }, berlakuSampai: { gt: now } },
    include: { campaign: true, customer: { select: { transaksiTerakhirPada: true } } },
  });
  let pengingat = 0;
  for (const p of ingat) {
    await prisma.penawaran.update({ where: { id: p.id }, data: { pengingatDikirimPada: now } });
    if (p.customer.transaksiTerakhirPada && p.customer.transaksiTerakhirPada > p.dikirimPada) continue;
    const sisa = Math.ceil((p.berlakuSampai - now) / DAY);
    await notifyCustomer(p.customerId, { jenis: 'penawaran', judul: `Pengingat: ${p.campaign.materiJudul}`, isi: `Penawaranmu berakhir ${sisa} hari lagi.`, tautan: '/penawaran', transaksional: false,
      email: `<h2>Jangan lewatkan penawaranmu</h2><p>${p.campaign.materiIsi}</p><p>Berakhir ${sisa} hari lagi.</p><p><a href="${config.appUrl}/penawaran">Klaim sekarang</a></p>` });
    pengingat++;
  }
  return { reaktivasiDikirim: dikirim, pengingat };
}

export const JOBS = { eskalasi: jobEskalasi, harian: jobHarian, reaktivasi: jobReaktivasi };

// NFR-10: setiap job idempoten dan dicatat ke log.
export async function jalankan(nama, pelaku = SISTEM) {
  const mulai = Date.now();
  try {
    const hasil = await JOBS[nama]();
    await prisma.jobRun.upsert({ where: { kunci: nama }, create: { kunci: nama, terakhir: new Date() }, update: { terakhir: new Date() } });
    const penting = Object.values(hasil).some((v) => typeof v === 'number' && v > 0);
    if (nama !== 'eskalasi' || penting || pelaku !== SISTEM) await logAktivitas(pelaku, `menjalankan job ${nama}`, 'Job', nama, { ...hasil, durasiMs: Date.now() - mulai });
    return hasil;
  } catch (e) {
    console.error(`[job ${nama}]`, e);
    await logAktivitas(SISTEM, `job ${nama} gagal`, 'Job', nama, { error: String(e.message || e) }).catch(() => {});
    throw e;
  }
}

const wibTanggal = (d) => new Date(new Date(d).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
async function kejarHarian(nama, jamWib, menitWib) {
  const run = await prisma.jobRun.findUnique({ where: { kunci: nama } });
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600e3);
  const lewatJadwal = wib.getUTCHours() * 60 + wib.getUTCMinutes() >= jamWib * 60 + menitWib;
  if (lewatJadwal && (!run || wibTanggal(run.terakhir) !== wibTanggal(now))) await jalankan(nama).catch(() => {});
}

export function mulaiJobs() {
  if (config.disableCron) return;
  const opt = { timezone: 'Asia/Jakarta' };
  cron.schedule('*/10 * * * *', () => jalankan('eskalasi').catch(() => {}), opt);
  cron.schedule('30 0 * * *', () => jalankan('harian').catch(() => {}), opt);
  cron.schedule('0 9 * * *', () => jalankan('reaktivasi').catch(() => {}), opt);
  setTimeout(async () => {
    await jalankan('eskalasi').catch(() => {});
    await kejarHarian('harian', 0, 30);
    await kejarHarian('reaktivasi', 9, 0);
  }, 2000);
}
