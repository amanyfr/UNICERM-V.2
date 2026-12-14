import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound } from '../lib/http.js';
import { requireStaff, requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { notifyCustomer } from '../lib/notify.js';
import { ubahPoin, withTx } from '../services/poin.js';

// FR-E5, FR-E6: verifikasi dan pemakaian kode oleh CS, untuk kode penukaran poin dan voucher campaign.
const r = Router();
r.use(requireStaff());
const ambil = async (kode) => {
  const p = await prisma.penukaran.findUnique({ where: { kode: String(kode || '').trim().toUpperCase() }, include: { benefit: true, customer: { select: { id: true, nama: true, tier: true, username: true } }, diverifikasiOleh: { select: { nama: true } } } });
  if (!p) throw notFound('Kode tidak ditemukan');
  return p;
};
const includeVoucher = { campaign: { select: { nama: true, materiJudul: true, jenisPenawaran: true, brandTarget: true } }, customer: { select: { id: true, nama: true, tier: true, username: true } },
  dipakaiOleh: { select: { nama: true } }, transaksiVoucher: { select: { nomorPesanan: true, nilai: true } } };
const ambilVoucher = (kode) => prisma.penawaran.findUnique({ where: { kodeVoucher: String(kode || '').trim().toUpperCase() }, include: includeVoucher });
const statusVoucher = (v) => {
  const kedaluwarsa = !v.dipakaiPada && v.berlakuSampai < new Date();
  return { kedaluwarsa, bisaDipakai: !v.dipakaiPada && !kedaluwarsa };
};

r.get('/', ah(async (req, res) => {
  const where = req.query.status ? { status: req.query.status } : {};
  const [list, voucher] = await Promise.all([
    prisma.penukaran.findMany({ where, orderBy: { id: 'desc' }, take: 100, include: { benefit: { select: { nama: true } }, customer: { select: { nama: true } }, diverifikasiOleh: { select: { nama: true } } } }),
    prisma.penawaran.findMany({ where: { kodeVoucher: { not: null } }, orderBy: { diklaimPada: 'desc' }, take: 50, include: includeVoucher }),
  ]);
  res.json({ penukaran: list, voucher });
}));
r.get('/:kode', ah(async (req, res) => {
  const v = await ambilVoucher(req.params.kode);
  if (v) return res.json({ jenis: 'voucher', voucher: v, ...statusVoucher(v) });
  const p = await ambil(req.params.kode);
  const kedaluwarsa = p.status === 'AKTIF' && p.berlakuSampai < new Date();
  res.json({ jenis: 'benefit', penukaran: p, bisaDipakai: p.status === 'AKTIF' && !kedaluwarsa, kedaluwarsa });
}));
r.post('/:kode/pakai', ah(async (req, res) => {
  const v = await ambilVoucher(req.params.kode);
  if (v) return pakaiVoucherCampaign(req, res, v);
  const p = await ambil(req.params.kode);
  if (p.status !== 'AKTIF') throw bad(`Kode sudah ${p.status.toLowerCase()}`);
  if (p.berlakuSampai < new Date()) throw bad('Kode sudah kedaluwarsa');
  const u = await prisma.penukaran.updateMany({ where: { id: p.id, status: 'AKTIF' }, data: { status: 'DIPAKAI', dipakaiPada: new Date(), diverifikasiOlehId: req.user.id } });
  if (!u.count) throw bad('Kode baru saja dipakai');
  await notifyCustomer(p.customerId, { jenis: 'poin', judul: `Kode ${p.kode} dipakai`, isi: p.benefit.nama, tautan: '/poin' });
  await logAktivitas(actorOf(req), 'memverifikasi kode penukaran', 'Penukaran', p.kode, { benefit: p.benefit.nama, customer: p.customer.nama });
  res.json({ ok: true });
}));
// Admin membatalkan kode aktif; poin dikembalikan.
r.post('/:kode/batal', requireAdmin, ah(async (req, res) => {
  const p = await ambil(req.params.kode);
  if (p.status !== 'AKTIF') throw bad('Hanya kode aktif yang bisa dibatalkan');
  await withTx(async (tx) => {
    await tx.penukaran.update({ where: { id: p.id }, data: { status: 'DIBATALKAN' } });
    await ubahPoin(tx, p.customerId, p.poin, 'PENGEMBALIAN', p.id, `Pembatalan kode ${p.kode}`);
    await notifyCustomer(p.customerId, { jenis: 'poin', judul: `Kode ${p.kode} dibatalkan`, isi: `${p.poin} poin dikembalikan ke saldomu.`, tautan: '/poin' }, tx);
    await logAktivitas(actorOf(req), 'membatalkan kode penukaran', 'Penukaran', p.kode, { poinDikembalikan: p.poin }, tx);
  });
  res.json({ ok: true });
}));
// Voucher campaign: sekali pakai, boleh ditautkan ke transaksi agar nilai penjualan campaign terukur.
async function pakaiVoucherCampaign(req, res, v) {
  if (v.dipakaiPada) throw bad('Voucher sudah dipakai');
  if (v.berlakuSampai < new Date()) throw bad('Voucher sudah kedaluwarsa');
  const nomor = String(req.body?.nomorPesanan || '').trim().toUpperCase();
  let t = null;
  if (nomor) {
    t = await prisma.transaksi.findFirst({ where: { nomorPesanan: nomor, dibatalkanPada: null } });
    if (!t) throw bad('Nomor pesanan belum tercatat. Catat transaksinya dulu, atau kosongkan nomor pesanan.');
    if (t.customerId && t.customerId !== v.customerId) throw bad('Nomor pesanan ini milik customer lain');
    if (t.tanggal < v.dikirimPada) throw bad('Pesanan ini terjadi sebelum voucher diterima customer');
  }
  const u = await prisma.penawaran.updateMany({ where: { id: v.id, dipakaiPada: null }, data: { dipakaiPada: new Date(), dipakaiOlehId: req.user.id, transaksiVoucherId: t?.id ?? null } });
  if (!u.count) throw bad('Voucher baru saja dipakai');
  await notifyCustomer(v.customerId, { jenis: 'penawaran', judul: `Voucher ${v.kodeVoucher} dipakai`, isi: v.campaign.materiJudul || v.campaign.nama, tautan: '/penawaran' });
  await logAktivitas(actorOf(req), 'memverifikasi voucher campaign', 'Penawaran', v.kodeVoucher, { campaign: v.campaign.nama, customer: v.customer.nama, nomorPesanan: t?.nomorPesanan || null });
  res.json({ ok: true });
}
export default r;
