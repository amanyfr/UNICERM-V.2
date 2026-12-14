import { prisma } from '../db.js';
import { getSettings } from '../lib/settings.js';
import { notifyCustomer } from '../lib/notify.js';
import { tierFor, poinTransaksi } from './rules.js';

const TIER_LABEL = { BRONZE: 'Bronze', SILVER: 'Silver', GOLD: 'Gold' };

// Menambah atau mengurangi poin dan mencatat Riwayat Poin.
// Sumber yang menambah total terkumpul: TRANSAKSI, SELAMAT_DATANG, REFERRAL, CAMPAIGN.
// PENUKARAN/PENGEMBALIAN hanya mengubah saldo. PEMBATALAN mengurangi saldo (min 0) dan total.
export async function ubahPoin(tx, customerId, jumlah, sumber, referensiId = null, keterangan = null) {
  const c = await tx.customer.findUnique({ where: { id: customerId } });
  const menambahTotal = ['TRANSAKSI', 'SELAMAT_DATANG', 'REFERRAL', 'CAMPAIGN'].includes(sumber);
  let saldo = c.saldoPoin + jumlah;
  let total = c.totalPoinTerkumpul;
  if (menambahTotal) total += jumlah;
  if (sumber === 'PEMBATALAN') { total = Math.max(0, total + jumlah); }
  let tercatat = jumlah;
  if (saldo < 0) { tercatat = jumlah - saldo; saldo = 0; } // BR-20: saldo tidak boleh negatif
  await tx.customer.update({ where: { id: customerId }, data: { saldoPoin: saldo, totalPoinTerkumpul: total } });
  await tx.riwayatPoin.create({ data: { customerId, sumber, referensiId, keterangan, jumlah: tercatat, saldoSetelah: saldo } });
  return { saldo, total };
}

// FR-E2: evaluasi tier dari total poin terkumpul; kirim notifikasi saat naik.
export async function evaluasiTier(tx, customerId, s) {
  const c = await tx.customer.findUnique({ where: { id: customerId } });
  const baru = tierFor(c.totalPoinTerkumpul, s);
  if (baru === c.tier) return c.tier;
  await tx.customer.update({ where: { id: customerId }, data: { tier: baru } });
  const naik = ['BRONZE', 'SILVER', 'GOLD'].indexOf(baru) > ['BRONZE', 'SILVER', 'GOLD'].indexOf(c.tier);
  if (naik) {
    await notifyCustomer(customerId, {
      jenis: 'tier', judul: `Selamat, kamu naik ke ${TIER_LABEL[baru]}!`,
      isi: `Pengali poinmu sekarang ×${String(s['BR-15'][baru]).replace('.', ',')}.`, tautan: '/poin',
      email: `<h2>Selamat, kamu naik ke ${TIER_LABEL[baru]}!</h2><p>Setiap transaksi kini menghasilkan poin ×${s['BR-15'][baru]}.</p>`,
    }, tx);
  }
  return baru;
}

// FR-E1, FR-D5, FR-D11: hubungkan transaksi ke akun dan beri poin, diproses dari tanggal paling lama.
export async function hubungkanTransaksi(tx, customerId, transaksiList) {
  const s = await getSettings();
  const urut = [...transaksiList].filter((t) => !t.dibatalkanPada && !t.customerId).sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
  let totalPoin = 0;
  for (const t of urut) {
    const c = await tx.customer.findUnique({ where: { id: customerId } });
    const poin = poinTransaksi(t.nilai, c.tier, s);
    const terakhir = !c.transaksiTerakhirPada || new Date(t.tanggal) > c.transaksiTerakhirPada ? t.tanggal : c.transaksiTerakhirPada;
    await tx.transaksi.update({ where: { id: t.id }, data: { customerId, statusKlaim: 'TERHUBUNG', poinDiberikan: poin } });
    await tx.customer.update({ where: { id: customerId }, data: { transaksiTerakhirPada: terakhir } });
    if (poin > 0) await ubahPoin(tx, customerId, poin, 'TRANSAKSI', t.id, `${t.nomorPesanan} · ${t.produk || 'Transaksi'}`);
    totalPoin += poin;
    await berikanPoinEkstra(tx, customerId, t);
    await berikanReferral(tx, customerId, s);
    await evaluasiTier(tx, customerId, s);
  }
  if (urut.length) {
    await notifyCustomer(customerId, {
      jenis: 'poin', judul: `Poin bertambah +${totalPoin}`,
      isi: `${urut.length} transaksi terhubung ke akunmu.`, tautan: '/poin',
    }, tx);
  }
  return { jumlah: urut.length, poin: totalPoin };
}

// BR-29: Poin Ekstra masuk saat transaksi berikutnya terhubung dalam masa berlaku penawaran.
async function berikanPoinEkstra(tx, customerId, t) {
  const pen = await tx.penawaran.findFirst({
    where: {
      customerId, status: 'DIKLAIM', transaksiPoinEkstraId: null,
      campaign: { jenisPenawaran: 'POIN_EKSTRA' },
      diklaimPada: { lte: t.tanggal }, berlakuSampai: { gte: t.tanggal },
    },
    include: { campaign: true }, orderBy: { diklaimPada: 'asc' },
  });
  if (!pen) return;
  const poin = pen.campaign.poinEkstra || 0;
  await tx.penawaran.update({ where: { id: pen.id }, data: { transaksiPoinEkstraId: t.id } });
  if (poin > 0) await ubahPoin(tx, customerId, poin, 'CAMPAIGN', pen.id, `Poin ekstra · ${pen.campaign.nama}`);
}

// BR-17, BR-23: poin referral sekali, setelah transaksi pertama customer baru terhubung.
async function berikanReferral(tx, customerId, s) {
  const c = await tx.customer.findUnique({ where: { id: customerId } });
  if (!c.direferensikanOlehId || c.referralDiberikan) return;
  const poin = s['BR-17'];
  await tx.customer.update({ where: { id: customerId }, data: { referralDiberikan: true } });
  await ubahPoin(tx, customerId, poin, 'REFERRAL', c.direferensikanOlehId, 'Bonus kode referral');
  await ubahPoin(tx, c.direferensikanOlehId, poin, 'REFERRAL', customerId, `Teman bergabung: ${c.nama}`);
  await evaluasiTier(tx, c.direferensikanOlehId, s);
  await notifyCustomer(c.direferensikanOlehId, { jenis: 'poin', judul: `Bonus referral +${poin}`, isi: `${c.nama} bertransaksi pertama kali dengan kodemu.`, tautan: '/poin' }, tx);
}

// FR-D9, BR-20: batalkan transaksi dan kurangi poin.
export async function batalkanTransaksi(tx, transaksiId) {
  const t = await tx.transaksi.findUnique({ where: { id: transaksiId } });
  if (!t || t.dibatalkanPada) return null;
  await tx.transaksi.update({ where: { id: t.id }, data: { dibatalkanPada: new Date() } });
  if (t.customerId && t.poinDiberikan > 0) {
    await ubahPoin(tx, t.customerId, -t.poinDiberikan, 'PEMBATALAN', t.id, `Pembatalan ${t.nomorPesanan}`);
    const s = await getSettings();
    await evaluasiTier(tx, t.customerId, s);
  }
  return t;
}

export const withTx = (fn) => prisma.$transaction(fn, { timeout: 30000 });
