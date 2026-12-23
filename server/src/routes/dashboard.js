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

// Beranda staf: tiket paling mendesak, antrean, sorotan, dan tindak lanjut (Admin dan CS).
r.get('/beranda', ah(async (req, res) => {
  const admin = req.user.role === 'ADMIN';
  const now = Date.now(), H = 864e5;
  const aktifWhere = { status: { not: 'SELESAI' } };
  if (!admin) aktifWhere.OR = [{ ditanganiOlehId: req.user.id }, { ditanganiOlehId: null }];
  const aktif = await prisma.tiket.findMany({ where: aktifWhere, orderBy: [{ batasWaktu: 'asc' }], include: { ditanganiOleh: { select: { nama: true } }, customer: { select: { nama: true } }, _count: { select: { pesan: true } } } });
  const ringkas = (t) => ({ id: t.id, nomor: t.nomorTiket, judul: t.judul, kontak: t.customer?.nama || t.namaKontak, brand: t.brand, kanal: t.kanalAsal, kategori: KATEGORI_LABEL[t.kategori], prioritas: t.prioritas, status: t.status, tereskalasi: t.tereskalasi, batasWaktu: t.batasWaktu, dibuatPada: t.dibuatPada, penangan: t.ditanganiOleh?.nama || null, pesan: t._count.pesan, dariUniBot: !!t.sesiChatId });
  const mendesak = aktif.filter((t) => t.batasWaktu.getTime() - now < 6 * 3600e3).length;

  // Statistik 30 hari terakhir dibanding 30 hari sebelumnya.
  const periode = async (a, b) => {
    const w = { dibuatPada: { gte: new Date(now - a * H), lt: new Date(now - b * H) } };
    const tutup = await prisma.tiket.findMany({ where: { status: 'SELESAI', ditutupPada: { gte: new Date(now - a * H), lt: new Date(now - b * H) } }, select: { terlambat: true } });
    const sesi = await prisma.sesiChat.groupBy({ by: ['hasil'], where: { ...w, jenis: 'KELUHAN' }, _count: true });
    const keluhan = sesi.reduce((n, x) => n + x._count, 0), olehAi = sesi.find((x) => x.hasil === 'SELESAI_OLEH_AI')?._count || 0;
    return { selesai: tutup.length, tepat: tutup.length ? Math.round((tutup.filter((t) => !t.terlambat).length / tutup.length) * 100) : null, ai: keluhan ? Math.round((olehAi / keluhan) * 100) : null, keluhan, olehAi };
  };
  const [ini, lalu] = await Promise.all([periode(30, 0), periode(60, 30)]);
  const selisih = (x, y) => (x == null || y == null ? null : x - y);

  // Sorotan otomatis.
  const sorotan = [];
  const kat = await prisma.tiket.groupBy({ by: ['kategori'], where: { dibuatPada: { gte: new Date(now - 30 * H) } }, _count: true, orderBy: { _count: { kategori: 'desc' } }, take: 1 });
  if (kat[0]) sorotan.push({ ikon: 'ticket', teks: `${KATEGORI_LABEL[kat[0].kategori]} paling banyak dikeluhkan 30 hari terakhir (${kat[0]._count} tiket).` });
  if (ini.keluhan) sorotan.push({ ikon: 'sparkle', teks: `Uni Bot menyelesaikan ${ini.olehAi} dari ${ini.keluhan} keluhan tanpa perlu tiket.` });
  const nilai = await prisma.tiket.findFirst({ where: { skorPenilaian: { not: null }, ...(admin ? {} : { ditanganiOlehId: req.user.id }) }, orderBy: { ditutupPada: 'desc' }, include: { customer: { select: { nama: true } } } });
  if (nilai) sorotan.push({ ikon: 'star', teks: `${nilai.customer?.nama || nilai.namaKontak} memberi ${nilai.skorPenilaian}★${nilai.komentarPenilaian ? `: "${nilai.komentarPenilaian}"` : ''}` });
  if (admin) {
    const c = await prisma.campaign.findFirst({ where: { status: 'TERKIRIM' }, orderBy: { tanggalKirim: 'desc' }, include: { _count: { select: { penawaran: true } } } });
    if (c) { const klaim = await prisma.penawaran.count({ where: { campaignId: c.id, status: 'DIKLAIM' } }); sorotan.push({ ikon: 'megaphone', teks: `Campaign "${c.nama}": ${klaim} dari ${c._count.penawaran} penawaran sudah diklaim.` }); }
  }

  // Tindak lanjut.
  const tindak = [];
  if (admin) {
    for (const t of aktif.filter((x) => x.tereskalasi).slice(0, 3)) tindak.push({ teks: `Tinjau eskalasi ${t.nomorTiket}: ${t.judul}`, label: 'Eskalasi', nada: 'bad', ke: `/admin/tiket/${t.id}`, orang: t.ditanganiOleh?.nama || null });
    const draf = await prisma.campaign.findMany({ where: { status: 'DRAFT' }, orderBy: { dibuatPada: 'desc' }, take: 2 });
    for (const c of draf) tindak.push({ teks: `Setujui campaign "${c.nama}"`, label: 'Draf', nada: 'warn', ke: `/admin/campaign/${c.id}`, orang: null });
    const lead = await prisma.lead.findMany({ where: { status: 'BARU' }, orderBy: { dibuatPada: 'desc' }, take: 2 });
    for (const l of lead) tindak.push({ teks: `Hubungi calon customer ${l.nama} (${l.minat})`, label: 'Lead', nada: 'info', ke: '/admin/lead', orang: l.nama });
  } else {
    for (const t of aktif.filter((x) => x.ditanganiOlehId === req.user.id || !x.ditanganiOlehId).slice(0, 4)) {
      const sisa = t.batasWaktu.getTime() - now;
      tindak.push({ teks: `${t.ditanganiOlehId ? 'Balas' : 'Ambil'} ${t.nomorTiket}: ${t.judul}`, label: sisa < 0 ? 'Terlambat' : sisa < 6 * 3600e3 ? 'Segera' : sisa < H ? 'Hari ini' : 'Besok', nada: sisa < 0 ? 'bad' : sisa < 6 * 3600e3 ? 'warn' : '', ke: `/cs/tiket/${t.id}`, orang: t.customer?.nama || t.namaKontak });
    }
  }
  const klaim = await prisma.klaimPesanan.count({ where: { status: 'MENUNGGU' } });
  if (klaim) tindak.push({ teks: `Periksa ${klaim} klaim pesanan yang menunggu`, label: 'Klaim', nada: 'info', ke: `${admin ? '/admin' : '/cs'}/transaksi`, orang: null });

  res.json({
    aktif: aktif.length, mendesak, tindakLanjut: tindak.length,
    utama: aktif[0] ? ringkas(aktif[0]) : null,
    antrean: aktif.slice(0, 5).map(ringkas),
    statistik: {
      selesai: { nilai: ini.selesai, selisih: lalu.selesai ? Math.round(((ini.selesai - lalu.selesai) / lalu.selesai) * 100) : null },
      tepat: { nilai: ini.tepat, selisih: selisih(ini.tepat, lalu.tepat) },
      ai: { nilai: ini.ai, selisih: selisih(ini.ai, lalu.ai) },
    },
    sorotan: sorotan.slice(0, 3), tindak: tindak.slice(0, 5),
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
