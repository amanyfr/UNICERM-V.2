import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';

// FR-B8: basis pengetahuan Uni Bot.
const r = Router();
r.use(requireAdmin);
function data(b) {
  if (!['UNI_SMILES', 'UNI_GIFT_STUDIO'].includes(b.brand)) throw bad('Pilih brand');
  const d = { brand: b.brand, kategori: String(b.kategori || '').trim(), pertanyaan: String(b.pertanyaan || '').trim(), jawaban: String(b.jawaban || '').trim(), aktif: b.aktif !== false };
  if (!d.kategori || !d.pertanyaan || !d.jawaban) throw bad('Kategori, pertanyaan, dan jawaban wajib diisi');
  return d;
}
r.get('/', ah(async (req, res) => {
  const where = {};
  if (req.query.brand) where.brand = req.query.brand;
  if (req.query.cari) where.OR = [{ pertanyaan: { contains: req.query.cari, mode: 'insensitive' } }, { jawaban: { contains: req.query.cari, mode: 'insensitive' } }];
  res.json({ entri: await prisma.basisPengetahuan.findMany({ where, orderBy: [{ brand: 'asc' }, { kategori: 'asc' }, { id: 'asc' }] }) });
}));
r.post('/', ah(async (req, res) => {
  const e = await prisma.basisPengetahuan.create({ data: data(req.body) });
  await logAktivitas(actorOf(req), 'menambah basis pengetahuan', 'BasisPengetahuan', e.id, { sesudah: e });
  res.json({ entri: e });
}));
r.put('/:id', ah(async (req, res) => {
  const lama = await prisma.basisPengetahuan.findUnique({ where: { id: int(req.params.id) } });
  if (!lama) throw notFound();
  const e = await prisma.basisPengetahuan.update({ where: { id: lama.id }, data: data(req.body) });
  await logAktivitas(actorOf(req), 'mengubah basis pengetahuan', 'BasisPengetahuan', e.id, { sebelum: lama, sesudah: e });
  res.json({ entri: e });
}));
r.delete('/:id', ah(async (req, res) => {
  const lama = await prisma.basisPengetahuan.findUnique({ where: { id: int(req.params.id) } });
  if (!lama) throw notFound();
  await prisma.basisPengetahuan.delete({ where: { id: lama.id } });
  await logAktivitas(actorOf(req), 'menghapus basis pengetahuan', 'BasisPengetahuan', lama.id, { sebelum: lama });
  res.json({ ok: true });
}));
export default r;
