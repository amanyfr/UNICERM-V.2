import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { draftCampaign, llmAktif } from '../lib/llm.js';
import { buatPenawaran, statistik, whereTarget, awalanVoucher } from '../services/campaign.js';

// FR-F1–F9: campaign dan template reaktivasi.
const r = Router();
r.use(requireAdmin);
const SEGMEN = ['PROSPEK', 'TIDAK_AKTIF', 'BERISIKO', 'BARU', 'LOYAL', 'REGULER'];
const JENIS = ['DISKON', 'BONUS_UPGRADE', 'POIN_EKSTRA', 'LINTAS_BRAND'];

function data(b) {
  const nama = String(b.nama || '').trim();
  if (!nama) throw bad('Nama campaign wajib diisi');
  if (!JENIS.includes(b.jenisPenawaran)) throw bad('Pilih jenis penawaran');
  const segmenTarget = (b.segmenTarget || []).filter((x) => SEGMEN.includes(x));
  const jenis = b.jenis === 'REAKTIVASI' ? 'REAKTIVASI' : 'CAMPAIGN';
  if (jenis === 'CAMPAIGN' && !segmenTarget.length) throw bad('Pilih minimal satu segmen target');
  const poinEkstra = b.jenisPenawaran === 'POIN_EKSTRA' ? int(b.poinEkstra) : null;
  if (b.jenisPenawaran === 'POIN_EKSTRA' && !(poinEkstra > 0)) throw bad('Isi jumlah poin ekstra');
  return {
    nama, jenis, segmenTarget: jenis === 'REAKTIVASI' ? (segmenTarget.length ? segmenTarget : ['TIDAK_AKTIF']) : segmenTarget,
    brandTarget: ['UNI_SMILES', 'UNI_GIFT_STUDIO'].includes(b.brandTarget) ? b.brandTarget : null, jenisPenawaran: b.jenisPenawaran,
    materiJudul: String(b.materiJudul || '').trim().slice(0, 120), materiIsi: String(b.materiIsi || '').trim().slice(0, 2000),
    kodeVoucher: b.jenisPenawaran === 'POIN_EKSTRA' ? null : awalanVoucher(b.kodeVoucher) || null, poinEkstra, goldLebihDulu: jenis === 'CAMPAIGN' && Boolean(b.goldLebihDulu),
  };
}

r.get('/', ah(async (req, res) => {
  const where = req.query.jenis ? { jenis: req.query.jenis } : {};
  const list = await prisma.campaign.findMany({ where, orderBy: { dibuatPada: 'desc' }, include: { disetujuiOleh: { select: { nama: true } } } });
  const out = [];
  for (const c of list) out.push({ ...c, statistik: await statistik(c.id), perkiraanPenerima: c.status === 'TERKIRIM' ? null : await prisma.customer.count({ where: whereTarget(c) }) });
  res.json({ campaign: out, aiAktif: llmAktif() });
}));

r.post('/perkiraan', ah(async (req, res) => {
  const seg = (req.body.segmenTarget || []).filter((x) => SEGMEN.includes(x));
  const where = whereTarget({ segmenTarget: seg });
  const [total, gold] = await Promise.all([prisma.customer.count({ where }), prisma.customer.count({ where: { ...where, tier: 'GOLD' } })]);
  res.json({ total, gold });
}));

// FR-F2: draf materi dibuat AI (atau templat bila AI tidak aktif).
r.post('/draf-ai', ah(async (req, res) => {
  const b = req.body;
  if (!JENIS.includes(b.jenisPenawaran)) throw bad('Pilih jenis penawaran dulu');
  const d = await draftCampaign({ nama: b.nama || 'Promo', segmen: b.segmenTarget || [], brand: b.brandTarget, jenisPenawaran: b.jenisPenawaran, kodeVoucher: b.kodeVoucher, poinEkstra: b.poinEkstra, reaktivasi: b.jenis === 'REAKTIVASI' });
  res.json(d);
}));

r.post('/', ah(async (req, res) => {
  const d = data(req.body);
  if (!d.materiJudul || !d.materiIsi) {
    const ai = await draftCampaign({ nama: d.nama, segmen: d.segmenTarget, brand: d.brandTarget, jenisPenawaran: d.jenisPenawaran, kodeVoucher: d.kodeVoucher, poinEkstra: d.poinEkstra, reaktivasi: d.jenis === 'REAKTIVASI' });
    d.materiJudul ||= ai.judul; d.materiIsi ||= ai.isi;
  }
  const c = await prisma.campaign.create({ data: d });
  await logAktivitas(actorOf(req), d.jenis === 'REAKTIVASI' ? 'membuat templat reaktivasi' : 'membuat campaign', 'Campaign', c.id, { sesudah: d });
  res.json({ campaign: c });
}));

async function ambil(req) {
  const c = await prisma.campaign.findUnique({ where: { id: int(req.params.id) }, include: { disetujuiOleh: { select: { nama: true } } } });
  if (!c) throw notFound('Campaign tidak ditemukan');
  return c;
}
r.get('/:id', ah(async (req, res) => {
  const c = await ambil(req);
  const penawaran = await prisma.penawaran.findMany({ where: { campaignId: c.id }, include: { customer: { select: { id: true, nama: true, tier: true, segmen: true } }, transaksiVoucher: { select: { nomorPesanan: true, nilai: true } } }, orderBy: { dikirimPada: 'asc' }, take: 300 });
  res.json({ campaign: { ...c, statistik: await statistik(c.id) }, penawaran });
}));

r.put('/:id', ah(async (req, res) => {
  const c = await ambil(req);
  if (c.status === 'TERKIRIM') throw bad('Campaign yang sudah dikirim tidak bisa diubah');
  const d = data({ ...req.body, jenis: c.jenis });
  const u = await prisma.campaign.update({ where: { id: c.id }, data: { ...d, status: c.jenis === 'REAKTIVASI' ? c.status : 'DRAFT', disetujuiOlehId: c.jenis === 'REAKTIVASI' ? c.disetujuiOlehId : null, disetujuiPada: c.jenis === 'REAKTIVASI' ? c.disetujuiPada : null } });
  await logAktivitas(actorOf(req), 'mengubah campaign', 'Campaign', c.id, { sebelum: { nama: c.nama, materiJudul: c.materiJudul, materiIsi: c.materiIsi }, sesudah: d });
  res.json({ campaign: u });
}));

// FR-F3: persetujuan sebelum dikirim; templat reaktivasi aktif setelah disetujui.
r.post('/:id/setujui', ah(async (req, res) => {
  const c = await ambil(req);
  if (c.status !== 'DRAFT') throw bad('Hanya draf yang bisa disetujui');
  if (!c.materiJudul || !c.materiIsi) throw bad('Lengkapi materi sebelum disetujui');
  const u = await prisma.campaign.update({ where: { id: c.id }, data: { status: 'DISETUJUI', disetujuiOlehId: req.user.id, disetujuiPada: new Date() } });
  await logAktivitas(actorOf(req), c.jenis === 'REAKTIVASI' ? 'mengaktifkan templat reaktivasi' : 'menyetujui campaign', 'Campaign', c.id);
  res.json({ campaign: u });
}));
r.post('/:id/nonaktifkan', ah(async (req, res) => {
  const c = await ambil(req);
  if (c.jenis !== 'REAKTIVASI') throw bad('Hanya templat reaktivasi');
  const u = await prisma.campaign.update({ where: { id: c.id }, data: { status: 'DRAFT' } });
  await logAktivitas(actorOf(req), 'menonaktifkan templat reaktivasi', 'Campaign', c.id);
  res.json({ campaign: u });
}));

r.post('/:id/kirim', ah(async (req, res) => {
  const c = await ambil(req);
  if (c.jenis !== 'CAMPAIGN') throw bad('Templat reaktivasi dikirim otomatis oleh sistem');
  if (c.status !== 'DISETUJUI') throw bad('Campaign harus disetujui sebelum dikirim');
  const target = await prisma.customer.findMany({ where: whereTarget(c), select: { id: true, tier: true } });
  if (!target.length) throw bad('Tidak ada customer di segmen target');
  await prisma.campaign.update({ where: { id: c.id }, data: { status: 'TERKIRIM', tanggalKirim: new Date() } });
  const n = await buatPenawaran(c, target);
  await logAktivitas(actorOf(req), 'mengirim campaign', 'Campaign', c.id, { penerima: n, goldLebihDulu: c.goldLebihDulu });
  res.json({ ok: true, penerima: n });
}));

r.delete('/:id', ah(async (req, res) => {
  const c = await ambil(req);
  if (c.status === 'TERKIRIM' || (await prisma.penawaran.count({ where: { campaignId: c.id } }))) throw bad('Campaign yang sudah punya penerima tidak bisa dihapus');
  await prisma.campaign.delete({ where: { id: c.id } });
  await logAktivitas(actorOf(req), 'menghapus campaign', 'Campaign', c.id, { sebelum: { nama: c.nama } });
  res.json({ ok: true });
}));
export default r;
