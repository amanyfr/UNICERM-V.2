import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound } from '../lib/http.js';
import { requireStaff, requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { notifyCustomer } from '../lib/notify.js';
import { ubahPoin, withTx } from '../services/poin.js';

// FR-E5, FR-E6: verifikasi dan pemakaian kode penukaran oleh CS.
const r = Router();
r.use(requireStaff());
const ambil = async (kode) => {
  const p = await prisma.penukaran.findUnique({ where: { kode: String(kode || '').trim().toUpperCase() }, include: { benefit: true, customer: { select: { id: true, nama: true, tier: true, username: true } }, diverifikasiOleh: { select: { nama: true } } } });
  if (!p) throw notFound('Kode tidak ditemukan');
  return p;
};
r.get('/', ah(async (req, res) => {
  const where = req.query.status ? { status: req.query.status } : {};
  const list = await prisma.penukaran.findMany({ where, orderBy: { id: 'desc' }, take: 100, include: { benefit: { select: { nama: true } }, customer: { select: { nama: true } }, diverifikasiOleh: { select: { nama: true } } } });
  res.json({ penukaran: list });
}));
r.get('/:kode', ah(async (req, res) => {
  const p = await ambil(req.params.kode);
  const kedaluwarsa = p.status === 'AKTIF' && p.berlakuSampai < new Date();
  res.json({ penukaran: p, bisaDipakai: p.status === 'AKTIF' && !kedaluwarsa, kedaluwarsa });
}));
r.post('/:kode/pakai', ah(async (req, res) => {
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
export default r;
