import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireStaff } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';

// FR-B4, FR-D12: calon customer dari Uni Bot.
const r = Router();
r.use(requireStaff());
r.get('/', ah(async (req, res) => {
  const where = {};
  if (req.query.status) where.status = req.query.status;
  if (req.query.brand) where.brand = req.query.brand;
  const lead = await prisma.lead.findMany({ where, orderBy: { dibuatPada: 'desc' }, include: { customer: { select: { id: true, nama: true } } } });
  const per = await prisma.lead.groupBy({ by: ['status'], _count: true });
  res.json({ lead, perStatus: Object.fromEntries(per.map((p) => [p.status, p._count])) });
}));
r.patch('/:id', ah(async (req, res) => {
  const l = await prisma.lead.findUnique({ where: { id: int(req.params.id) } });
  if (!l) throw notFound();
  if (!['BARU', 'DIHUBUNGI', 'MENJADI_CUSTOMER'].includes(req.body.status)) throw bad('Status tidak valid');
  let customerId = l.customerId;
  if (req.body.status === 'MENJADI_CUSTOMER' && !customerId) {
    const c = await prisma.customer.findFirst({ where: { OR: [{ email: l.kontak.toLowerCase() }, { noWhatsapp: l.kontak.replace(/\D/g, '').replace(/^0/, '62') }] } });
    customerId = c?.id ?? null;
  }
  const u = await prisma.lead.update({ where: { id: l.id }, data: { status: req.body.status, customerId } });
  await logAktivitas(actorOf(req), 'mengubah status lead', 'Lead', l.id, { sebelum: { status: l.status }, sesudah: { status: u.status } });
  res.json({ lead: u });
}));
export default r;
