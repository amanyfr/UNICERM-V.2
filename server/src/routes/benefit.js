import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';

// FR-E3: katalog benefit dikelola Admin.
const r = Router();
r.use(requireAdmin);
function data(b) {
  const nama = String(b.nama || '').trim();
  if (!nama) throw bad('Nama benefit wajib diisi');
  if (!['UNI_SMILES', 'UNI_GIFT_STUDIO', 'SEMUA'].includes(b.brand)) throw bad('Pilih brand');
  const poin = int(b.poinDibutuhkan);
  if (!(poin > 0)) throw bad('Poin dibutuhkan harus lebih dari 0');
  const kuota = b.kuotaPerCustomer ? int(b.kuotaPerCustomer) : null;
  return { nama, deskripsi: b.deskripsi?.trim() || null, brand: b.brand, poinDibutuhkan: poin, khususTier: b.khususTier || null,
    kuotaPerCustomer: kuota, periodeKuota: kuota ? (b.periodeKuota === 'TAHUNAN' ? 'TAHUNAN' : 'TIDAK_ADA') : 'TIDAK_ADA', status: b.status === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF' };
}
r.get('/', ah(async (_req, res) => {
  const list = await prisma.benefit.findMany({ orderBy: [{ status: 'asc' }, { poinDibutuhkan: 'asc' }], include: { _count: { select: { penukaran: true } } } });
  res.json({ benefit: list });
}));
r.post('/', ah(async (req, res) => {
  const b = await prisma.benefit.create({ data: data(req.body) });
  await logAktivitas(actorOf(req), 'menambah benefit', 'Benefit', b.id, { sesudah: b });
  res.json({ benefit: b });
}));
r.put('/:id', ah(async (req, res) => {
  const lama = await prisma.benefit.findUnique({ where: { id: int(req.params.id) } });
  if (!lama) throw notFound();
  const b = await prisma.benefit.update({ where: { id: lama.id }, data: data(req.body) });
  await logAktivitas(actorOf(req), 'mengubah benefit', 'Benefit', b.id, { sebelum: lama, sesudah: b });
  res.json({ benefit: b });
}));
export default r;
