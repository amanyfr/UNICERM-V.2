import { Router } from 'express';
import { prisma } from '../db.js';
import { ah } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';

// NFR-12: log aktivitas, hanya Admin.
const r = Router();
r.use(requireAdmin);
r.get('/', ah(async (req, res) => {
  const q = req.query;
  const where = {};
  if (q.pelaku) where.pelakuTipe = q.pelaku;
  if (q.objek) where.objek = q.objek;
  if (q.cari) where.OR = [{ aksi: { contains: q.cari, mode: 'insensitive' } }, { pelakuNama: { contains: q.cari, mode: 'insensitive' } }, { objekId: { contains: q.cari, mode: 'insensitive' } }];
  const halaman = Math.max(1, Number(q.halaman) || 1);
  const [log, total] = await Promise.all([
    prisma.logAktivitas.findMany({ where, orderBy: { waktu: 'desc' }, skip: (halaman - 1) * 50, take: 50 }),
    prisma.logAktivitas.count({ where }),
  ]);
  res.json({ log, total, halaman, jumlahHalaman: Math.max(1, Math.ceil(total / 50)) });
}));
export default r;
