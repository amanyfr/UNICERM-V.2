import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, HttpError, int } from '../lib/http.js';

// FR-G6, FR-G7: notifikasi in-app untuk customer dan staf.
const r = Router();
r.use((req, _res, next) => (req.user ? next() : next(new HttpError(401, 'Silakan masuk dulu'))));
const penerima = (req) => ({ penerimaTipe: req.user.kind === 'customer' ? 'CUSTOMER' : 'USER', penerimaId: req.user.id });

r.get('/', ah(async (req, res) => {
  const where = penerima(req);
  if (req.query.belum === '1') where.dibacaPada = null;
  const [list, belumDibaca] = await Promise.all([
    prisma.notifikasi.findMany({ where, orderBy: { dibuatPada: 'desc' }, take: Math.min(Number(req.query.limit) || 50, 200) }),
    prisma.notifikasi.count({ where: { ...penerima(req), dibacaPada: null } }),
  ]);
  res.json({ notifikasi: list, belumDibaca });
}));
r.post('/baca-semua', ah(async (req, res) => {
  const u = await prisma.notifikasi.updateMany({ where: { ...penerima(req), dibacaPada: null }, data: { dibacaPada: new Date() } });
  res.json({ ok: true, jumlah: u.count });
}));
r.post('/:id/baca', ah(async (req, res) => {
  await prisma.notifikasi.updateMany({ where: { id: int(req.params.id), ...penerima(req), dibacaPada: null }, data: { dibacaPada: new Date() } });
  res.json({ ok: true });
}));
export default r;
