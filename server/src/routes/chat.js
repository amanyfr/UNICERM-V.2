import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad, HttpError, int } from '../lib/http.js';
import { getSettings } from '../lib/settings.js';
import { klasifikasi, jawabPertanyaan, usulkanSolusi, deteksiBrand } from '../lib/llm.js';
import { buatTiket } from '../services/tiket.js';
import { BRAND_LABEL, KANAL_LABEL, maskEmail, normalizeWa, rupiah } from '../lib/util.js';
import { logAktivitas } from '../lib/log.js';

const r = Router();
// Satu Uni Bot melayani dua brand. Brand sesi diisi dari penanda website asal (?source=),
// dikenali dari isi pesan atau nomor pesanan, atau ditanyakan bila keluhan belum jelas brand-nya.
const BRANDS = { 'uni-smiles': 'UNI_SMILES', 'uni-gift-studio': 'UNI_GIFT_STUDIO', UNI_SMILES: 'UNI_SMILES', UNI_GIFT_STUDIO: 'UNI_GIFT_STUDIO' };
const brandOf = (v) => BRANDS[v] || null;
const PILIH_BRAND = { type: 'choice', pilihan: [{ nilai: 'UNI_SMILES', label: 'Uni-Smiles (photobooth)' }, { nilai: 'UNI_GIFT_STUDIO', label: 'Uni Gift Studio (kado & hampers)' }] };
const brandDariJawaban = (t) => deteksiBrand(t) || (/smiles|^1\b/i.test(t) ? 'UNI_SMILES' : /gift|studio|^2\b/i.test(t) ? 'UNI_GIFT_STUDIO' : null);

// BR-27: 20 pesan per 10 menit per token/IP.
const rate = new Map();
function cekRate(keys, max) {
  const now = Date.now();
  for (const k of keys) {
    const l = (rate.get(k) || []).filter((t) => now - t < 10 * 60e3);
    if (l.length >= max) throw new HttpError(429, 'Kamu mengirim terlalu banyak pesan. Coba lagi beberapa menit lagi.');
    l.push(now); rate.set(k, l);
  }
}
export const resetChatRate = () => rate.clear();

function tokenOf(req) {
  const t = String(req.get('x-guest-token') || req.body?.guestToken || req.query.token || '');
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(t)) throw bad('Token tamu tidak valid');
  return t;
}

// Ambil sesi aktif; sesi ditutup setelah BR-27.sesiMenit tanpa pesan.
async function sesiAktif(req, buat = true, brandAwal = null) {
  const s = await getSettings();
  const token = tokenOf(req);
  const customerId = req.user?.kind === 'customer' ? req.user.id : null;
  let sesi = await prisma.sesiChat.findFirst({ where: { tokenTamu: token, ditutupPada: null }, orderBy: { id: 'desc' } });
  if (sesi && Date.now() - sesi.aktivitasTerakhir.getTime() > s['BR-27'].sesiMenit * 60e3) {
    await prisma.sesiChat.update({ where: { id: sesi.id }, data: { ditutupPada: new Date(), hasil: sesi.hasil || 'DITINGGALKAN' } });
    sesi = null;
  }
  if (!sesi && buat) sesi = await prisma.sesiChat.create({ data: { tokenTamu: token, brand: brandAwal, customerId } });
  if (sesi && customerId && !sesi.customerId) sesi = await prisma.sesiChat.update({ where: { id: sesi.id }, data: { customerId } }); // FR-B10
  return sesi;
}

const ai = (sesiChatId, isi, data) => prisma.pesan.create({ data: { sesiChatId, pengirim: 'AI', isi, data: data ?? undefined } });
const pesanOut = (p) => ({ id: p.id, pengirim: p.pengirim, isi: p.isi, data: p.data, umpanBalik: p.umpanBalik, waktu: p.waktu });

async function konteksCustomer(customerId) {
  if (!customerId) return null;
  const c = await prisma.customer.findUnique({ where: { id: customerId } });
  const tiket = await prisma.tiket.findFirst({ where: { customerId, status: { not: 'SELESAI' } }, orderBy: { id: 'desc' } });
  return { c, ringkas: `${c.nama}, tier ${c.tier}, saldo ${c.saldoPoin} poin, total terkumpul ${c.totalPoinTerkumpul}.${tiket ? ` Tiket aktif ${tiket.nomorTiket} (${tiket.status}).` : ''}` };
}

async function kartuTiket(t) {
  return { type: 'ticket', id: t.id, nomor: t.nomorTiket, judul: t.judul, nomorPesanan: t.nomorPesanan, kanal: KANAL_LABEL[t.kanalAsal], batasWaktu: t.batasWaktu, prioritas: t.prioritas, emailTersamar: t.kontak.includes('@') ? maskEmail(t.kontak) : null };
}

async function buatTiketDariSesi(sesi, { namaKontak, kontak, customerId }) {
  const k = sesi.konteks || {};
  const t = await prisma.$transaction((tx) => buatTiket(tx, {
    customerId, namaKontak, kontak, sesiChatId: sesi.id, kanalAsal: 'WEBSITE', brand: k.brand || sesi.brand || 'UNI_GIFT_STUDIO',
    nomorPesanan: k.nomorPesanan, judul: (k.keluhan || 'Keluhan dari chat').slice(0, 80), kategori: k.kategori || 'LAINNYA',
    mendesak: k.mendesak, keluhan: k.keluhan,
  }, customerId ? { tipe: 'CUSTOMER', id: customerId, nama: namaKontak } : { tipe: 'SISTEM', nama: 'Uni Bot' }));
  await prisma.sesiChat.update({ where: { id: sesi.id }, data: { hasil: 'TIKET', puas: false, tahap: 'selesai' } });
  const msg = await ai(sesi.id, `Tiket ${t.nomorTiket} sudah dibuat dan diteruskan ke CS. Kami membalas paling lambat 24 jam.`, await kartuTiket(t));
  return [msg];
}

r.get('/sesi', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  if (!sesi) return res.json({ sesi: null, pesan: [] });
  const pesan = await prisma.pesan.findMany({ where: { sesiChatId: sesi.id }, orderBy: { id: 'asc' } });
  res.json({ sesi: { id: sesi.id, tahap: sesi.tahap, brand: sesi.brand }, pesan: pesan.map(pesanOut) });
}));

r.post('/baru', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  if (sesi) await prisma.sesiChat.update({ where: { id: sesi.id }, data: { ditutupPada: new Date(), hasil: sesi.hasil || (sesi.jenis ? 'DITINGGALKAN' : 'TERJAWAB') } });
  res.json({ ok: true });
}));

r.post('/pesan', ah(async (req, res) => {
  const s = await getSettings();
  const lim = s['BR-27'];
  const isi = String(req.body.isi || '').trim();
  if (!isi) throw bad('Pesan kosong');
  if (isi.length > lim.karakter) throw bad(`Pesan maksimal ${lim.karakter} karakter`);
  cekRate(['t:' + tokenOf(req), 'ip:' + req.ip], lim.pesanPer10Menit);
  const sesi = await sesiAktif(req, true, brandOf(req.body.source));
  const jumlah = await prisma.pesan.count({ where: { sesiChatId: sesi.id, pengirim: 'CUSTOMER' } });
  if (jumlah >= lim.pesanPerSesi) throw new HttpError(429, 'Sesi chat sudah mencapai batas pesan. Mulai chat baru atau minta dibuatkan tiket.');
  const pc = await prisma.pesan.create({ data: { sesiChatId: sesi.id, pengirim: 'CUSTOMER', isi } });
  await prisma.sesiChat.update({ where: { id: sesi.id }, data: { aktivitasTerakhir: new Date() } });
  const out = [pc];
  const kb = await prisma.basisPengetahuan.findMany({ where: { aktif: true } });
  const k = sesi.konteks || {};
  const ctx = await konteksCustomer(sesi.customerId);

  if (sesi.tahap === 'minta_brand') {
    const b = brandDariJawaban(isi);
    if (!b) out.push(await ai(sesi.id, 'Supaya tepat sasaran, ini soal layanan yang mana?', PILIH_BRAND));
    else out.push(...await setelahBrand(sesi, b, ctx));
  } else if (sesi.tahap === 'minta_pesanan') {
    const tidakAda = /(tidak|nggak|gak|ga) (ada|punya|tahu)|lupa/i.test(isi);
    const m = isi.match(/\b([A-Z0-9]{8,20})\b/i);
    if (!m && !tidakAda) {
      out.push(await ai(sesi.id, 'Boleh kirim nomor pesanannya? Contoh: 2412019KX7T3. Kalau tidak ada, ketik "tidak ada".'));
    } else {
      const nomorPesanan = m ? m[1].toUpperCase() : null;
      const trx = nomorPesanan ? await prisma.transaksi.findFirst({ where: { nomorPesanan } }) : null;
      const brandK = trx?.brand || k.brand;
      const info = trx ? `${KANAL_LABEL[trx.kanal]}, ${trx.tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}${trx.produk ? ', ' + trx.produk : ''}` : null;
      const solusi = await usulkanSolusi(k.keluhan, k.kategori, kb.filter((e) => !brandK || e.brand === brandK), nomorPesanan, info ? `${nomorPesanan} (${info})` : null);
      await prisma.sesiChat.update({ where: { id: sesi.id }, data: { tahap: 'tanya_puas', brand: brandK, konteks: { ...k, nomorPesanan, brand: brandK } } });
      out.push(await ai(sesi.id, solusi, { type: 'choice', brand: brandK, pilihan: [{ nilai: 'ya', label: 'Ya, sudah cukup' }, { nilai: 'tidak', label: 'Belum, hubungi CS' }] }));
    }
  } else if (sesi.tahap === 'tanya_puas' || sesi.tahap === 'minta_kontak') {
    out.push(...await jawabPuas(req, sesi, /^(ya|iya|sudah|cukup|oke|ok|baik|makasih|terima kasih)/i.test(isi)));
  } else {
    const kl = await klasifikasi(isi);
    const brandPesan = deteksiBrand(isi) || (kl.kategori === 'PHOTOBOOTH' ? 'UNI_SMILES' : null);
    if (kl.jenis === 'KELUHAN') {
      const kBaru = { keluhan: isi, kategori: kl.kategori, mendesak: kl.mendesak, brand: brandPesan };
      if (!brandPesan) {
        await prisma.sesiChat.update({ where: { id: sesi.id }, data: { jenis: 'KELUHAN', tahap: 'minta_brand', konteks: kBaru } });
        out.push(await ai(sesi.id, `Maaf atas kendalanya${ctx ? ', Kak ' + ctx.c.nama.split(' ')[0] : ''}. Keluhan ini soal layanan yang mana?`, PILIH_BRAND));
      } else {
        await prisma.sesiChat.update({ where: { id: sesi.id }, data: { jenis: 'KELUHAN', tahap: 'minta_pesanan', brand: brandPesan, konteks: kBaru } });
        out.push(await ai(sesi.id, mintaPesanan(brandPesan, ctx), { brand: brandPesan }));
      }
    } else {
      const j = await jawabPertanyaan(isi, kb, { nama: ctx?.c.nama, brand: brandPesan || sesi.brand, dataCustomer: ctx?.ringkas });
      await prisma.sesiChat.update({ where: { id: sesi.id }, data: { jenis: sesi.jenis || 'PERTANYAAN', hasil: sesi.hasil || 'TERJAWAB', brand: j.brand || sesi.brand } });
      let data = { sumber: j.sumber, brand: j.brand };
      if (j.gangguan || j.tidakTahu) data = { ...data, type: 'offer_ticket' };
      else if (kl.minat && !sesi.customerId && !k.leadDitawarkan) {
        data = { ...data, type: 'lead_form', minat: isi.slice(0, 120) };
        await prisma.sesiChat.update({ where: { id: sesi.id }, data: { konteks: { ...k, leadDitawarkan: true } } });
      }
      out.push(await ai(sesi.id, j.teks + (data.type === 'lead_form' ? ' Mau dihubungi tim kami untuk info lengkap? Tinggalkan nama dan kontakmu ya.' : ''), data));
    }
  }
  res.json({ sesiId: sesi.id, pesan: out.map(pesanOut) });
}));

function mintaPesanan(brand, ctx) {
  const sapa = ctx ? `, Kak ${ctx.c.nama.split(' ')[0]}` : '';
  return brand === 'UNI_SMILES'
    ? `Aku bantu cek ya${sapa}. Boleh kirim nomor pesanan atau nomor booking photobooth-nya? Kalau tidak ada, ketik "tidak ada".`
    : `Aku bantu cek ya${sapa}. Boleh kirim nomor pesanan Uni Gift Studio-nya? Kalau tidak ada, ketik "tidak ada".`;
}

// Setelah brand keluhan diketahui: lanjut minta nomor pesanan, atau langsung teruskan ke CS.
async function setelahBrand(sesi, brand, ctx) {
  const k = { ...(sesi.konteks || {}), brand };
  if (k.lanjut === 'tiket') {
    await prisma.sesiChat.update({ where: { id: sesi.id }, data: { brand, konteks: k } });
    return jawabPuas(null, { ...sesi, brand, konteks: k }, false);
  }
  await prisma.sesiChat.update({ where: { id: sesi.id }, data: { brand, tahap: 'minta_pesanan', konteks: k } });
  return [await ai(sesi.id, mintaPesanan(brand, ctx), { brand })];
}

async function jawabPuas(req, sesi, puas) {
  const out = [];
  if (puas) {
    await prisma.sesiChat.update({ where: { id: sesi.id }, data: { puas: true, hasil: 'SELESAI_OLEH_AI', tahap: 'selesai' } });
    out.push(await ai(sesi.id, 'Senang bisa membantu! Kalau ada kendala lain, chat aku lagi ya.'));
    return out;
  }
  if (sesi.customerId) {
    const c = await prisma.customer.findUnique({ where: { id: sesi.customerId } });
    return buatTiketDariSesi(sesi, { namaKontak: c.nama, kontak: c.email, customerId: c.id });
  }
  // FR-B7: pengunjung tanpa login wajib mengisi nama dan kontak.
  await prisma.sesiChat.update({ where: { id: sesi.id }, data: { tahap: 'minta_kontak' } });
  out.push(await ai(sesi.id, 'Baik, aku teruskan ke CS. Isi nama dan email atau nomor WhatsApp supaya CS bisa membalas.', { type: 'contact_form' }));
  return out;
}

r.post('/pilih', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  if (sesi?.tahap === 'minta_brand') {
    const b = brandOf(req.body.nilai);
    if (!b) throw bad('Pilih salah satu brand');
    const pc = await prisma.pesan.create({ data: { sesiChatId: sesi.id, pengirim: 'CUSTOMER', isi: BRAND_LABEL[b] } });
    const out = await setelahBrand(sesi, b, await konteksCustomer(sesi.customerId));
    return res.json({ pesan: [pc, ...out].map(pesanOut) });
  }
  if (!sesi || sesi.tahap !== 'tanya_puas') throw bad('Tidak ada pertanyaan yang menunggu jawaban');
  const label = req.body.nilai === 'ya' ? 'Ya, sudah cukup' : 'Belum, hubungi CS';
  const pc = await prisma.pesan.create({ data: { sesiChatId: sesi.id, pengirim: 'CUSTOMER', isi: label } });
  const out = await jawabPuas(req, sesi, req.body.nilai === 'ya');
  res.json({ pesan: [pc, ...out].map(pesanOut) });
}));

// Buat tiket dari tawaran Uni Bot (gangguan atau pertanyaan yang tidak terjawab).
r.post('/tiket', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  if (!sesi) throw bad('Sesi tidak ditemukan');
  const terakhir = await prisma.pesan.findFirst({ where: { sesiChatId: sesi.id, pengirim: 'CUSTOMER' }, orderBy: { id: 'desc' } });
  const kl = await klasifikasi(terakhir?.isi || '');
  const brandT = deteksiBrand(terakhir?.isi) || sesi.brand;
  const konteks = { ...(sesi.konteks || {}), keluhan: terakhir?.isi, kategori: kl.kategori, mendesak: kl.mendesak, brand: brandT };
  if (!brandT) {
    await prisma.sesiChat.update({ where: { id: sesi.id }, data: { jenis: 'KELUHAN', tahap: 'minta_brand', konteks: { ...konteks, lanjut: 'tiket' } } });
    return res.json({ pesan: [pesanOut(await ai(sesi.id, 'Baik, aku teruskan ke CS. Ini soal layanan yang mana?', PILIH_BRAND))] });
  }
  await prisma.sesiChat.update({ where: { id: sesi.id }, data: { jenis: 'KELUHAN', brand: brandT, konteks } });
  const s2 = await prisma.sesiChat.findUnique({ where: { id: sesi.id } });
  const out = await jawabPuas(req, s2, false);
  res.json({ pesan: out.map(pesanOut) });
}));

r.post('/kontak', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  if (!sesi || sesi.tahap !== 'minta_kontak') throw bad('Tidak ada tiket yang menunggu kontak');
  const nama = String(req.body.nama || '').trim();
  let kontak = String(req.body.kontak || '').trim().toLowerCase();
  if (!nama) throw bad('Nama wajib diisi');
  if (!kontak.includes('@')) { kontak = normalizeWa(kontak); if (!kontak) throw bad('Isi email atau nomor WhatsApp yang valid'); }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kontak)) throw bad('Format email tidak valid');
  const c = await prisma.customer.findFirst({ where: { OR: [{ email: kontak }, { noWhatsapp: kontak }] } });
  const pc = await prisma.pesan.create({ data: { sesiChatId: sesi.id, pengirim: 'CUSTOMER', isi: `${nama} · ${kontak}` } });
  const out = await buatTiketDariSesi(sesi, { namaKontak: nama, kontak, customerId: c?.id ?? null });
  res.json({ pesan: [pc, ...out].map(pesanOut) });
}));

// FR-B4: catat calon customer.
r.post('/lead', ah(async (req, res) => {
  const sesi = await sesiAktif(req, false);
  const nama = String(req.body.nama || '').trim();
  const kontak = String(req.body.kontak || '').trim();
  if (!nama || !kontak) throw bad('Nama dan kontak wajib diisi');
  const brand = brandOf(req.body.brand) || sesi?.brand || deteksiBrand(req.body.minat) || 'UNI_GIFT_STUDIO';
  const lead = await prisma.lead.create({ data: { nama, kontak, brand, minat: String(req.body.minat || 'Bertanya lewat Uni Bot').slice(0, 200), sesiChatId: sesi?.id } });
  await logAktivitas({ tipe: 'SISTEM', nama: 'Uni Bot' }, 'mencatat calon customer', 'Lead', lead.id, { brand });
  const msg = sesi ? await ai(sesi.id, `Terima kasih, ${nama.split(' ')[0]}! Tim ${BRAND_LABEL[brand]} akan menghubungimu segera.`) : null;
  res.json({ ok: true, pesan: msg ? [pesanOut(msg)] : [] });
}));

// FR-B12: umpan balik suka/tidak suka dan jawab ulang.
r.post('/umpan-balik', ah(async (req, res) => {
  const p = await prisma.pesan.findUnique({ where: { id: int(req.body.pesanId) }, include: { sesiChat: true } });
  if (!p || p.pengirim !== 'AI' || p.sesiChat.tokenTamu !== tokenOf(req)) throw bad('Pesan tidak ditemukan');
  const nilai = req.body.nilai === 'SUKA' ? 'SUKA' : req.body.nilai === 'TIDAK_SUKA' ? 'TIDAK_SUKA' : null;
  await prisma.pesan.update({ where: { id: p.id }, data: { umpanBalik: p.umpanBalik === nilai ? null : nilai } });
  res.json({ ok: true, umpanBalik: p.umpanBalik === nilai ? null : nilai });
}));

r.post('/jawab-ulang', ah(async (req, res) => {
  const p = await prisma.pesan.findUnique({ where: { id: int(req.body.pesanId) }, include: { sesiChat: true } });
  if (!p || p.pengirim !== 'AI' || p.sesiChat.tokenTamu !== tokenOf(req)) throw bad('Pesan tidak ditemukan');
  const tanya = await prisma.pesan.findFirst({ where: { sesiChatId: p.sesiChatId, pengirim: 'CUSTOMER', id: { lt: p.id } }, orderBy: { id: 'desc' } });
  if (!tanya) throw bad('Tidak ada pertanyaan untuk dijawab ulang');
  const kb = await prisma.basisPengetahuan.findMany({ where: { aktif: true } });
  const ctx = await konteksCustomer(p.sesiChat.customerId);
  const j = await jawabPertanyaan(tanya.isi + ' (jelaskan dengan cara lain)', kb, { nama: ctx?.c.nama, brand: p.data?.brand || p.sesiChat.brand, dataCustomer: ctx?.ringkas });
  const u = await prisma.pesan.update({ where: { id: p.id }, data: { isi: j.teks, umpanBalik: null, data: { ...(p.data || {}), brand: j.brand } } });
  res.json({ pesan: pesanOut(u) });
}));

// Untuk sapaan halaman chat bagi customer yang login (FR-B11).
r.get('/konteks', ah(async (req, res) => {
  if (req.user?.kind !== 'customer') return res.json({ customer: null });
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const tiket = await prisma.tiket.findFirst({ where: { customerId: c.id, status: { not: 'SELESAI' } }, orderBy: { id: 'desc' } });
  res.json({ customer: { nama: c.nama, tier: c.tier, saldoPoin: c.saldoPoin }, tiketAktif: tiket ? { id: tiket.id, nomor: tiket.nomorTiket, status: tiket.status } : null });
}));

export default r;
export { rupiah };
