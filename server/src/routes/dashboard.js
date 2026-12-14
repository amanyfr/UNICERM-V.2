import { Router } from 'express';
import { prisma } from '../db.js';
import { ah } from '../lib/http.js';
import { requireStaff, requireAdmin } from '../lib/auth.js';
import { statistik } from '../services/campaign.js';
import { KATEGORI_LABEL } from '../services/rules.js';

// FR-G1–G3: dasbor tiket, customer, campaign, dan Uni Bot.
const r = Router();
r.use(requireStaff());

function rentang(q) {
  const sampai = q.sampai ? new Date(q.sampai + 'T23:59:59+07:00') : new Date();
  const dari = q.dari ? new Date(q.dari + 'T00:00:00+07:00') : new Date(sampai.getTime() - 29 * 864e5);
  return { dari, sampai };
}
const hariWib = (d) => new Date(new Date(d).getTime() + 7 * 3600e3).toISOString().slice(0, 10);

r.get('/tiket', ah(async (req, res) => {
  const { dari, sampai } = rentang(req.query);
  const where = { dibuatPada: { gte: dari, lte: sampai } };
  if (req.query.brand) where.brand = req.query.brand;
  if (req.query.saya === '1') where.ditanganiOlehId = req.user.id;
  const list = await prisma.tiket.findMany({ where, include: { ditanganiOleh: { select: { nama: true } } } });
  const selesai = list.filter((t) => t.status === 'SELESAI');
  const durasi = selesai.map((t) => (t.ditutupPada - t.dibuatPada) / 3600e3);
  const nilai = selesai.filter((t) => t.skorPenilaian);
  const hitung = (key) => list.reduce((m, t) => ((m[t[key]] = (m[t[key]] || 0) + 1), m), {});
  const tren = {};
  for (let d = new Date(dari); d <= sampai; d = new Date(d.getTime() + 864e5)) tren[hariWib(d)] = { masuk: 0, selesai: 0 };
  for (const t of list) { const k = hariWib(t.dibuatPada); if (tren[k]) tren[k].masuk++; }
  for (const t of selesai) { const k = hariWib(t.ditutupPada); if (tren[k]) tren[k].selesai++; }
  const perCs = {};
  for (const t of selesai) { const n = t.ditanganiOleh?.nama || '—'; perCs[n] ||= { selesai: 0, tepat: 0 }; perCs[n].selesai++; if (!t.terlambat) perCs[n].tepat++; }
  res.json({
    total: list.length, perStatus: hitung('status'), perPrioritas: hitung('prioritas'), perKanal: hitung('kanalAsal'),
    perKategori: Object.entries(hitung('kategori')).map(([k, v]) => ({ kategori: k, label: KATEGORI_LABEL[k], jumlah: v })).sort((a, b) => b.jumlah - a.jumlah),
    selesai: selesai.length, tepatWaktu: selesai.filter((t) => !t.terlambat).length, persenTepatWaktu: selesai.length ? Math.round((selesai.filter((t) => !t.terlambat).length / selesai.length) * 100) : null,
    rataJamSelesai: durasi.length ? Math.round((durasi.reduce((a, b) => a + b, 0) / durasi.length) * 10) / 10 : null,
    tereskalasi: list.filter((t) => t.tereskalasi).length, rataPenilaian: nilai.length ? Math.round((nilai.reduce((a, t) => a + t.skorPenilaian, 0) / nilai.length) * 10) / 10 : null, jumlahPenilaian: nilai.length,
    tren: Object.entries(tren).map(([tanggal, v]) => ({ tanggal, ...v })), perCs: Object.entries(perCs).map(([nama, v]) => ({ nama, ...v })),
  });
}));

r.get('/customer', requireAdmin, ah(async (req, res) => {
  const { dari, sampai } = rentang(req.query);
  const aktif = { hapusAkunDiprosesPada: null };
  const g = async (by) => Object.fromEntries((await prisma.customer.groupBy({ by: [by], where: aktif, _count: true })).map((x) => [x[by], x._count]));
  const [perSegmen, perTier, perStatus, total, baru, trx, lead, perKanalRaw] = await Promise.all([
    g('segmen'), g('tier'), g('statusAktivitas'), prisma.customer.count({ where: aktif }),
    prisma.customer.count({ where: { ...aktif, tanggalDaftar: { gte: dari, lte: sampai } } }),
    prisma.transaksi.aggregate({ where: { dibatalkanPada: null, tanggal: { gte: dari, lte: sampai } }, _sum: { nilai: true }, _count: true }),
    prisma.lead.groupBy({ by: ['status'], _count: true }),
    prisma.transaksi.groupBy({ by: ['kanal'], where: { dibatalkanPada: null, tanggal: { gte: dari, lte: sampai } }, _count: true, _sum: { nilai: true } }),
  ]);
  const terhubung = await prisma.transaksi.count({ where: { dibatalkanPada: null, tanggal: { gte: dari, lte: sampai }, customerId: { not: null } } });
  res.json({
    total, baru, perSegmen, perTier, perStatus, transaksi: { jumlah: trx._count, nilai: trx._sum.nilai || 0, terhubung },
    perKanal: perKanalRaw.map((k) => ({ kanal: k.kanal, jumlah: k._count, nilai: k._sum.nilai || 0 })),
    lead: Object.fromEntries(lead.map((l) => [l.status, l._count])),
  });
}));

r.get('/campaign', requireAdmin, ah(async (req, res) => {
  const { dari, sampai } = rentang(req.query);
  const list = await prisma.campaign.findMany({ where: { OR: [{ status: 'TERKIRIM' }, { jenis: 'REAKTIVASI' }] }, orderBy: { dibuatPada: 'desc' } });
  const campaign = [];
  for (const c of list) campaign.push({ id: c.id, nama: c.nama, jenis: c.jenis, jenisPenawaran: c.jenisPenawaran, tanggalKirim: c.tanggalKirim, ...(await statistik(c.id)) });
  const sesi = await prisma.sesiChat.findMany({ where: { dibuatPada: { gte: dari, lte: sampai } }, select: { hasil: true, jenis: true } });
  const umpan = await prisma.pesan.groupBy({ by: ['umpanBalik'], where: { pengirim: 'AI', waktu: { gte: dari, lte: sampai }, umpanBalik: { not: null } }, _count: true });
  const hitung = (k) => sesi.reduce((m, s) => ((m[s[k] || 'LAINNYA'] = (m[s[k] || 'LAINNYA'] || 0) + 1), m), {});
  const keluhan = sesi.filter((s) => s.jenis === 'KELUHAN');
  res.json({
    campaign, uniBot: {
      sesi: sesi.length, perHasil: hitung('hasil'), perJenis: hitung('jenis'),
      persenSelesaiAi: keluhan.length ? Math.round((keluhan.filter((s) => s.hasil === 'SELESAI_OLEH_AI').length / keluhan.length) * 100) : null,
      umpanBalik: Object.fromEntries(umpan.map((u) => [u.umpanBalik, u._count])),
    },
  });
}));
export default r;
