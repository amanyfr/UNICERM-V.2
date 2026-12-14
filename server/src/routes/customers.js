import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireStaff, requireAdmin, isAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { maskEmail, maskPhone } from '../lib/util.js';
import { getSettings } from '../lib/settings.js';
import { addDays } from '../lib/time.js';

// FR-D7, FR-D8: data customer. CS melihat data tersamar; Admin melihat profil lengkap.
const r = Router();
r.use(requireStaff());

function out(c, req, extra = {}) {
  const admin = isAdmin(req);
  return {
    id: c.id, nama: c.nama, username: c.username, email: admin ? c.email : maskEmail(c.email), noWhatsapp: admin ? c.noWhatsapp : maskPhone(c.noWhatsapp),
    tier: c.tier, segmen: c.segmen, statusAktivitas: c.statusAktivitas, saldoPoin: c.saldoPoin, totalPoinTerkumpul: c.totalPoinTerkumpul,
    tanggalDaftar: c.tanggalDaftar, transaksiTerakhirPada: c.transaksiTerakhirPada, metodeDaftar: c.metodeDaftar, profilLengkap: c.profilLengkap,
    hapusAkunDimintaPada: c.hapusAkunDimintaPada, hapusAkunDiprosesPada: c.hapusAkunDiprosesPada, ...extra,
  };
}

r.get('/', ah(async (req, res) => {
  const q = req.query;
  const where = { hapusAkunDiprosesPada: null };
  if (q.segmen) where.segmen = q.segmen;
  if (q.tier) where.tier = q.tier;
  if (q.status) where.statusAktivitas = q.status;
  if (q.hapus === '1') where.hapusAkunDimintaPada = { not: null };
  if (q.cari) where.OR = [{ nama: { contains: q.cari, mode: 'insensitive' } }, { username: { contains: q.cari, mode: 'insensitive' } }, { email: { contains: q.cari, mode: 'insensitive' } }, { noWhatsapp: { contains: q.cari } }];
  const list = await prisma.customer.findMany({ where, orderBy: { tanggalDaftar: 'desc' }, take: 500, include: { _count: { select: { transaksi: { where: { dibatalkanPada: null } } } } } });
  const per = await prisma.customer.groupBy({ by: ['segmen'], where: { hapusAkunDiprosesPada: null }, _count: true });
  res.json({ customer: list.map((c) => out(c, req, { jumlahTransaksi: c._count.transaksi })), perSegmen: Object.fromEntries(per.map((p) => [p.segmen, p._count])) });
}));

r.get('/:id', ah(async (req, res) => {
  const c = await prisma.customer.findUnique({ where: { id: int(req.params.id) } });
  if (!c) throw notFound('Customer tidak ditemukan');
  const [transaksi, tiket, riwayat, penukaran] = await Promise.all([
    prisma.transaksi.findMany({ where: { customerId: c.id }, orderBy: { tanggal: 'desc' } }),
    prisma.tiket.findMany({ where: { customerId: c.id }, orderBy: { dibuatPada: 'desc' }, select: { id: true, nomorTiket: true, judul: true, status: true, prioritas: true, dibuatPada: true } }),
    isAdmin(req) ? prisma.riwayatPoin.findMany({ where: { customerId: c.id }, orderBy: { id: 'desc' }, take: 50 }) : [],
    prisma.penukaran.findMany({ where: { customerId: c.id }, include: { benefit: { select: { nama: true } } }, orderBy: { id: 'desc' } }),
  ]);
  const s = await getSettings();
  res.json({
    customer: out(c, req, { kodeReferral: isAdmin(req) ? c.kodeReferral : undefined, berlanggananEmail: c.berlanggananEmail, persetujuanDataPada: isAdmin(req) ? c.persetujuanDataPada : undefined, versiPersetujuan: isAdmin(req) ? c.versiPersetujuan : undefined,
      batasHapus: c.hapusAkunDimintaPada ? addDays(c.hapusAkunDimintaPada, s['BR-30']) : null }),
    transaksi, tiket, riwayatPoin: riwayat, penukaran,
  });
}));

// BR-30: proses hapus akun. Data pribadi dianonimkan; transaksi tetap untuk laporan.
r.post('/:id/hapus', requireAdmin, ah(async (req, res) => {
  const c = await prisma.customer.findUnique({ where: { id: int(req.params.id) } });
  if (!c) throw notFound();
  if (c.hapusAkunDiprosesPada) throw bad('Akun sudah dihapus');
  await prisma.$transaction(async (tx) => {
    await tx.customer.update({ where: { id: c.id }, data: {
      nama: 'Customer dihapus', email: `dihapus-${c.id}@unicerm.invalid`, username: `dihapus_${c.id}`, noWhatsapp: null, passwordHash: null, googleId: null,
      berlanggananEmail: false, emailTransaksional: false, hapusAkunDiprosesPada: new Date(),
    } });
    await tx.tiket.updateMany({ where: { customerId: c.id }, data: { namaKontak: 'Customer dihapus', kontak: '-' } });
    await tx.lead.updateMany({ where: { customerId: c.id }, data: { nama: 'Customer dihapus', kontak: '-' } });
    await tx.tokenAturUlangPassword.deleteMany({ where: { customerId: c.id } });
    await logAktivitas(actorOf(req), 'memproses hapus akun', 'Customer', c.id, { dimintaPada: c.hapusAkunDimintaPada }, tx);
  });
  res.json({ ok: true });
}));
export default r;
