import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, forbidden, notFound, int } from '../lib/http.js';
import { requireStaff, isAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { notifyCustomer, notifyUsers } from '../lib/notify.js';
import { sendEmail } from '../lib/email.js';
import { buatTiket, eskalasi } from '../services/tiket.js';
import { KATEGORI_LABEL, PRIORITAS_RANK, PRIORITAS_KATEGORI } from '../services/rules.js';
import { maskEmail, maskPhone, normalizeWa, BRAND_LABEL } from '../lib/util.js';

const r = Router();
r.use(requireStaff());
const KATEGORI = Object.keys(KATEGORI_LABEL);
const sisaJam = (t) => (new Date(t.batasWaktu) - Date.now()) / 3600e3;

function out(t, req) {
  const admin = isAdmin(req);
  const kontak = admin ? t.kontak : t.kontak.includes('@') ? maskEmail(t.kontak) : maskPhone(t.kontak);
  return {
    id: t.id, nomorTiket: t.nomorTiket, judul: t.judul, kategori: t.kategori, kategoriLabel: KATEGORI_LABEL[t.kategori], prioritas: t.prioritas,
    status: t.status, tereskalasi: t.tereskalasi, alasanEskalasi: t.alasanEskalasi, eskalasiPada: t.eskalasiPada, terlambat: t.terlambat, batasWaktu: t.batasWaktu,
    sisaJam: t.status === 'SELESAI' ? null : Math.round(sisaJam(t) * 10) / 10, kanalAsal: t.kanalAsal, brand: t.brand, nomorPesanan: t.nomorPesanan,
    namaKontak: t.namaKontak, kontak, customerId: t.customerId, customer: t.customer ? { id: t.customer.id, nama: t.customer.nama, tier: t.customer.tier, segmen: t.customer.segmen } : null,
    penangan: t.ditanganiOleh ? { id: t.ditanganiOleh.id, nama: t.ditanganiOleh.nama } : null, solusi: t.solusi, skorPenilaian: t.skorPenilaian, komentarPenilaian: t.komentarPenilaian,
    dibuatPada: t.dibuatPada, ditutupPada: t.ditutupPada,
  };
}
const INCLUDE = { customer: { select: { id: true, nama: true, tier: true, segmen: true } }, ditanganiOleh: { select: { id: true, nama: true } } };

// FR-C3/C4: daftar tiket, urut prioritas lalu sisa waktu.
r.get('/', ah(async (req, res) => {
  const q = req.query;
  const where = {};
  if (q.status === 'aktif') where.status = { not: 'SELESAI' };
  else if (['BARU', 'DIPROSES', 'SELESAI'].includes(q.status)) where.status = q.status;
  if (q.prioritas) where.prioritas = q.prioritas;
  if (q.kategori) where.kategori = q.kategori;
  if (q.brand) where.brand = q.brand;
  if (q.kanal) where.kanalAsal = q.kanal;
  if (q.eskalasi === '1') where.tereskalasi = true;
  if (q.saya === '1') where.ditanganiOlehId = req.user.id;
  if (q.cari) where.OR = [{ nomorTiket: { contains: q.cari, mode: 'insensitive' } }, { judul: { contains: q.cari, mode: 'insensitive' } }, { namaKontak: { contains: q.cari, mode: 'insensitive' } }, { nomorPesanan: { contains: q.cari, mode: 'insensitive' } }];
  const list = await prisma.tiket.findMany({ where, include: INCLUDE, take: 500, orderBy: { dibuatPada: 'desc' } });
  list.sort((a, b) => {
    const sa = a.status === 'SELESAI', sb = b.status === 'SELESAI';
    if (sa !== sb) return sa ? 1 : -1;
    if (sa) return new Date(b.ditutupPada) - new Date(a.ditutupPada);
    return PRIORITAS_RANK[a.prioritas] - PRIORITAS_RANK[b.prioritas] || new Date(a.batasWaktu) - new Date(b.batasWaktu);
  });
  const base = { status: { not: 'SELESAI' } };
  const [aktif, baru, tinggi, tereskalasi, mendekati] = await Promise.all([
    prisma.tiket.count({ where: base }), prisma.tiket.count({ where: { status: 'BARU' } }),
    prisma.tiket.count({ where: { ...base, prioritas: 'TINGGI' } }), prisma.tiket.count({ where: { ...base, tereskalasi: true } }),
    prisma.tiket.count({ where: { ...base, batasWaktu: { lte: new Date(Date.now() + 6 * 3600e3) } } }),
  ]);
  res.json({ tiket: list.map((t) => out(t, req)), ringkas: { aktif, baru, tinggi, tereskalasi, mendekati } });
}));

// FR-C2: CS mencatat keluhan dari WhatsApp, Shopee, atau TikTok Shop.
r.post('/', ah(async (req, res) => {
  const b = req.body;
  if (!['WHATSAPP', 'SHOPEE', 'TIKTOK_SHOP', 'WEBSITE'].includes(b.kanalAsal)) throw bad('Pilih kanal asal');
  if (!['UNI_SMILES', 'UNI_GIFT_STUDIO'].includes(b.brand)) throw bad('Pilih brand');
  if (!KATEGORI.includes(b.kategori)) throw bad('Pilih kategori');
  const namaKontak = String(b.namaKontak || '').trim();
  let kontak = String(b.kontak || '').trim().toLowerCase();
  if (!namaKontak || !kontak) throw bad('Nama dan kontak wajib diisi');
  if (!kontak.includes('@')) { kontak = normalizeWa(kontak) || kontak; }
  const judul = String(b.judul || '').trim();
  const keluhan = String(b.keluhan || '').trim();
  if (!judul || !keluhan) throw bad('Judul dan isi keluhan wajib diisi');
  const c = await prisma.customer.findFirst({ where: { OR: [{ email: kontak }, { noWhatsapp: kontak }] } });
  const t = await prisma.$transaction((tx) => buatTiket(tx, {
    customerId: c?.id, namaKontak, kontak, kanalAsal: b.kanalAsal, brand: b.brand, nomorPesanan: b.nomorPesanan?.trim() || null,
    judul, kategori: b.kategori, mendesak: Boolean(b.mendesak), prioritas: b.prioritas || undefined, keluhan,
  }, actorOf(req)));
  await prisma.tiket.update({ where: { id: t.id }, data: { ditanganiOlehId: req.user.id, status: 'DIPROSES' } });
  res.json({ tiket: { id: t.id, nomorTiket: t.nomorTiket } });
}));

async function ambil(req) {
  const t = await prisma.tiket.findUnique({ where: { id: int(req.params.id) }, include: INCLUDE });
  if (!t) throw notFound('Tiket tidak ditemukan');
  return t;
}

r.get('/:id', ah(async (req, res) => {
  const t = await ambil(req);
  const [pesan, chat, riwayat] = await Promise.all([
    prisma.pesanTiket.findMany({ where: { tiketId: t.id }, orderBy: { id: 'asc' } }),
    t.sesiChatId ? prisma.pesan.findMany({ where: { sesiChatId: t.sesiChatId }, orderBy: { id: 'asc' } }) : [],
    t.customerId ? prisma.tiket.findMany({ where: { customerId: t.customerId, id: { not: t.id } }, orderBy: { dibuatPada: 'desc' }, take: 5, select: { id: true, nomorTiket: true, judul: true, status: true, dibuatPada: true } }) : [],
  ]);
  const transaksi = t.nomorPesanan ? await prisma.transaksi.findFirst({ where: { nomorPesanan: t.nomorPesanan } }) : null;
  res.json({ tiket: out(t, req), pesan, chat: chat.map((p) => ({ id: p.id, pengirim: p.pengirim, isi: p.isi, waktu: p.waktu })), riwayat, transaksi });
}));

// FR-C5, FR-C6, FR-C9: ubah status, kategori, prioritas; selesai wajib solusi.
r.patch('/:id', ah(async (req, res) => {
  const t = await ambil(req);
  const b = req.body;
  const data = {};
  if (t.status === 'SELESAI') throw bad('Tiket sudah selesai');
  if (b.kategori && b.kategori !== t.kategori) {
    if (!KATEGORI.includes(b.kategori)) throw bad('Kategori tidak valid');
    data.kategori = b.kategori;
    if (!b.prioritas) data.prioritas = PRIORITAS_KATEGORI[b.kategori];
  }
  if (b.prioritas && b.prioritas !== t.prioritas) {
    if (!['TINGGI', 'SEDANG', 'RENDAH'].includes(b.prioritas)) throw bad('Prioritas tidak valid');
    data.prioritas = b.prioritas;
  }
  if (b.ambil) data.ditanganiOlehId = req.user.id;
  if (b.status && b.status !== t.status) {
    if (b.status === 'SELESAI') {
      if (t.tereskalasi && !isAdmin(req)) throw forbidden('Tiket tereskalasi hanya dapat ditutup Admin');
      const solusi = String(b.solusi || t.solusi || '').trim();
      if (!solusi) throw bad('Tuliskan solusi sebelum menandai selesai');
      data.solusi = solusi; data.ditutupPada = new Date();
      data.terlambat = data.ditutupPada > t.batasWaktu;
    } else if (b.status === 'DIPROSES') {
      if (!t.ditanganiOlehId) data.ditanganiOlehId = req.user.id;
    } else throw bad('Status tidak valid');
    data.status = b.status;
  }
  if (b.solusi !== undefined && !data.solusi) data.solusi = String(b.solusi).trim() || null;
  if (!Object.keys(data).length) return res.json({ tiket: out(t, req) });
  const u = await prisma.$transaction(async (tx) => {
    const u = await tx.tiket.update({ where: { id: t.id }, data, include: INCLUDE });
    if (data.status === 'SELESAI') {
      await tx.pesanTiket.create({ data: { tiketId: t.id, pengirimTipe: 'SISTEM', isi: `Tiket diselesaikan oleh ${req.user.nama}. Solusi: ${data.solusi}` } });
      if (t.customerId) {
        await notifyCustomer(t.customerId, { jenis: 'tiket', judul: `Tiket ${t.nomorTiket} selesai`, isi: data.solusi.slice(0, 140), tautan: `/tiket/${t.id}`,
          email: `<h2>Tiket ${t.nomorTiket} selesai</h2><p><b>${t.judul}</b></p><p>Solusi: ${data.solusi}</p><p>Beri penilaian layanan kami di halaman Tiket saya.</p>` }, tx);
      } else if (t.kontak.includes('@')) {
        await sendEmail({ to: t.kontak, subject: `Tiket ${t.nomorTiket} selesai`, html: `<h2>Tiket ${t.nomorTiket} selesai</h2><p>Halo ${t.namaKontak},</p><p>Solusi: ${data.solusi}</p><p>Terima kasih telah menghubungi ${BRAND_LABEL[t.brand]}.</p>` });
      }
    } else if (data.status === 'DIPROSES' && t.customerId) {
      await notifyCustomer(t.customerId, { jenis: 'tiket', judul: `Tiket ${t.nomorTiket} sedang diproses`, isi: `Ditangani ${req.user.nama}.`, tautan: `/tiket/${t.id}` }, tx);
    }
    const sebelum = {}; for (const k of Object.keys(data)) sebelum[k] = t[k] instanceof Object && !(t[k] instanceof Date) ? undefined : t[k];
    await logAktivitas(actorOf(req), data.status === 'SELESAI' ? 'menyelesaikan tiket' : 'mengubah tiket', 'Tiket', t.nomorTiket, { sebelum, sesudah: data }, tx);
    return u;
  });
  res.json({ tiket: out(u, req) });
}));

// FR-C7: balasan ke customer atau catatan internal.
r.post('/:id/pesan', ah(async (req, res) => {
  const t = await ambil(req);
  const isi = String(req.body.isi || '').trim();
  if (!isi) throw bad('Pesan kosong');
  const internal = Boolean(req.body.internal);
  if (t.status === 'SELESAI' && !internal) throw bad('Tiket sudah selesai');
  const p = await prisma.$transaction(async (tx) => {
    const p = await tx.pesanTiket.create({ data: { tiketId: t.id, pengirimTipe: req.user.role === 'ADMIN' ? 'ADMIN' : 'CS', pengirimId: req.user.id, pengirimNama: req.user.nama, isi, catatanInternal: internal } });
    if (!internal) {
      const upd = {};
      if (t.status === 'BARU') upd.status = 'DIPROSES';
      if (!t.ditanganiOlehId) upd.ditanganiOlehId = req.user.id;
      if (Object.keys(upd).length) await tx.tiket.update({ where: { id: t.id }, data: upd });
      if (t.customerId) await notifyCustomer(t.customerId, { jenis: 'tiket', judul: `Balasan CS · ${t.nomorTiket}`, isi: isi.slice(0, 140), tautan: `/tiket/${t.id}` }, tx);
      else if (t.kontak.includes('@')) await sendEmail({ to: t.kontak, subject: `Balasan untuk tiket ${t.nomorTiket}`, html: `<p>Halo ${t.namaKontak},</p><p>${isi.replace(/</g, '&lt;')}</p><p>— ${req.user.nama}, ${BRAND_LABEL[t.brand]}</p>` });
    }
    return p;
  });
  res.json({ pesan: p });
}));

// FR-C12: eskalasi manual.
r.post('/:id/eskalasi', ah(async (req, res) => {
  const t = await ambil(req);
  const ok = await prisma.$transaction((tx) => eskalasi(tx, t, 'MANUAL', actorOf(req)));
  if (!ok) throw bad('Tiket sudah tereskalasi atau selesai');
  if (req.body.catatan) await prisma.pesanTiket.create({ data: { tiketId: t.id, pengirimTipe: 'CS', pengirimId: req.user.id, pengirimNama: req.user.nama, isi: `Eskalasi: ${req.body.catatan}`, catatanInternal: true } });
  res.json({ ok: true });
}));

export default r;
