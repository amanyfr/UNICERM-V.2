import { prisma } from '../db.js';
import { getSettings } from '../lib/settings.js';
import { addDays, addHours } from '../lib/time.js';
import { notifyCustomer } from '../lib/notify.js';
import { config } from '../config.js';
import { randomCode } from '../lib/util.js';

export const JENIS_LABEL = { DISKON: 'Diskon', BONUS_UPGRADE: 'Bonus / upgrade', POIN_EKSTRA: 'Poin ekstra', LINTAS_BRAND: 'Lintas brand' };

export function whereTarget(c) {
  const w = { hapusAkunDiprosesPada: null };
  if (c.segmenTarget?.length) w.segmen = { in: c.segmenTarget };
  return w;
}

// FR-F4, BR-24, BR-26: buat penawaran untuk penerima. Gold menerima lebih dulu bila diaktifkan.
export async function buatPenawaran(campaign, customers) {
  const s = await getSettings();
  const now = new Date();
  const rows = customers.map((c) => {
    const dikirimPada = campaign.goldLebihDulu && c.tier !== 'GOLD' ? addHours(now, s['BR-26']) : now;
    return { campaignId: campaign.id, customerId: c.id, dikirimPada, berlakuSampai: addDays(dikirimPada, s['BR-24']) };
  });
  const r = await prisma.penawaran.createMany({ data: rows, skipDuplicates: true });
  await kirimPenawaranJatuhTempo();
  return r.count;
}

// Mengirim notifikasi in-app dan email untuk penawaran yang waktu kirimnya sudah tiba.
export async function kirimPenawaranJatuhTempo() {
  const list = await prisma.penawaran.findMany({ where: { emailTerkirimPada: null, dikirimPada: { lte: new Date() } }, include: { campaign: true }, take: 2000 });
  for (const p of list) {
    const c = p.campaign;
    await notifyCustomer(p.customerId, {
      jenis: 'penawaran', judul: c.materiJudul || c.nama, isi: c.materiIsi.slice(0, 160), tautan: '/penawaran', transaksional: false,
      email: `<h2>${c.materiJudul || c.nama}</h2><p>${c.materiIsi}</p><p><a href="${config.appUrl}/penawaran">Klaim penawaran</a> · berlaku sampai ${p.berlakuSampai.toLocaleDateString('id-ID')}</p>`,
    });
    await prisma.penawaran.update({ where: { id: p.id }, data: { emailTerkirimPada: new Date() } });
  }
  return list.length;
}

// Voucher unik per penerima: semua jenis kecuali poin ekstra memakai kode yang diverifikasi CS.
export const pakaiVoucher = (c) => c.jenisPenawaran !== 'POIN_EKSTRA';
export const awalanVoucher = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

// Membuat kode unik (mis. HEMAT20-7KQ2) untuk penawaran yang diklaim. Aman dipanggil berulang.
export async function pastikanKodeVoucher(p) {
  if (p.kodeVoucher || p.status !== 'DIKLAIM' || !pakaiVoucher(p.campaign)) return p;
  const awalan = awalanVoucher(p.campaign.kodeVoucher) || 'PROMO';
  for (let i = 0; i < 5; i++) {
    try {
      await prisma.penawaran.updateMany({ where: { id: p.id, kodeVoucher: null }, data: { kodeVoucher: `${awalan}-${randomCode(4)}` } });
      break;
    } catch (e) { if (e.code !== 'P2002') throw e; }
  }
  return prisma.penawaran.findUnique({ where: { id: p.id }, include: { campaign: true } });
}

// Statistik per campaign: terkirim, diklaim, kembali aktif (BR-25).
export async function statistik(campaignId) {
  const s = await getSettings();
  const list = await prisma.penawaran.findMany({ where: { campaignId }, select: { customerId: true, dikirimPada: true, status: true, dipakaiPada: true, transaksiVoucher: { select: { nilai: true } } } });
  let kembali = 0;
  for (const p of list) {
    const t = await prisma.transaksi.findFirst({ where: { customerId: p.customerId, dibatalkanPada: null, tanggal: { gte: p.dikirimPada, lte: addDays(p.dikirimPada, s['BR-25']) } }, select: { id: true } });
    if (t) kembali++;
  }
  const terkirim = list.filter((p) => p.dikirimPada <= new Date()).length;
  return { penerima: list.length, terkirim, diklaim: list.filter((p) => p.status === 'DIKLAIM').length, kembaliAktif: kembali,
    dipakai: list.filter((p) => p.dipakaiPada).length, nilaiVoucher: list.reduce((n, p) => n + (p.transaksiVoucher?.nilai || 0), 0) };
}
