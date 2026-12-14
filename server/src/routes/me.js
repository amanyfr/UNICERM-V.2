import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireCustomer } from '../lib/auth.js';
import { getSettings } from '../lib/settings.js';
import { normalizeWa, randomCode, KANAL_LABEL } from '../lib/util.js';
import { addDays, wibYear, HOUR } from '../lib/time.js';
import { logAktivitas } from '../lib/log.js';
import { notifyCustomer, notifyUsers } from '../lib/notify.js';
import { ubahPoin, withTx } from '../services/poin.js';
import { pastikanKodeVoucher } from '../services/campaign.js';
import { hubungkanWhatsapp, hubungkanTiket, prosesKlaim } from '../services/linking.js';
import { KATEGORI_LABEL } from '../services/rules.js';

const r = Router();
r.use(requireCustomer);
const TIER_RANK = { BRONZE: 0, SILVER: 1, GOLD: 2 };
const pelaku = (req) => ({ tipe: 'CUSTOMER', id: req.user.id, nama: req.user.nama });

function profilOut(c) {
  return {
    id: c.id, username: c.username, nama: c.nama, email: c.email, noWhatsapp: c.noWhatsapp, metodeDaftar: c.metodeDaftar,
    punyaPassword: Boolean(c.passwordHash), profilLengkap: c.profilLengkap, tier: c.tier, segmen: c.segmen, statusAktivitas: c.statusAktivitas,
    saldoPoin: c.saldoPoin, totalPoinTerkumpul: c.totalPoinTerkumpul, kodeReferral: c.kodeReferral, tanggalDaftar: c.tanggalDaftar,
    berlanggananEmail: c.berlanggananEmail, emailTransaksional: c.emailTransaksional, hapusAkunDimintaPada: c.hapusAkunDimintaPada,
  };
}
function progresTier(c, s) {
  const b = s['BR-10'];
  if (c.tier === 'GOLD') return { berikutnya: null, target: b.GOLD, kurang: 0, persen: 100 };
  const target = c.tier === 'BRONZE' ? b.SILVER : b.GOLD;
  const dasar = c.tier === 'BRONZE' ? 0 : b.SILVER;
  return { berikutnya: c.tier === 'BRONZE' ? 'SILVER' : 'GOLD', target, kurang: Math.max(0, target - c.totalPoinTerkumpul), persen: Math.min(100, Math.round(((c.totalPoinTerkumpul - dasar) / (target - dasar)) * 100)) };
}
const wherePenawaranTerlihat = (customerId) => ({ customerId, dikirimPada: { lte: new Date() } });

r.get('/ringkasan', ah(async (req, res) => {
  const s = await getSettings();
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const [tiketAktif, penawaran, notif, belumDibaca, riwayat] = await Promise.all([
    prisma.tiket.findMany({ where: { customerId: c.id, status: { not: 'SELESAI' } }, orderBy: { dibuatPada: 'desc' }, take: 3 }),
    prisma.penawaran.findMany({ where: { ...wherePenawaranTerlihat(c.id), status: 'TERKIRIM', berlakuSampai: { gt: new Date() } }, include: { campaign: true }, orderBy: { dikirimPada: 'desc' }, take: 3 }),
    prisma.notifikasi.findMany({ where: { penerimaTipe: 'CUSTOMER', penerimaId: c.id }, orderBy: { dibuatPada: 'desc' }, take: 4 }),
    prisma.notifikasi.count({ where: { penerimaTipe: 'CUSTOMER', penerimaId: c.id, dibacaPada: null } }),
    prisma.riwayatPoin.findMany({ where: { customerId: c.id }, orderBy: { id: 'desc' }, take: 4 }),
  ]);
  const [jumlahTransaksi, jumlahReferral] = await Promise.all([
    prisma.transaksi.count({ where: { customerId: c.id, dibatalkanPada: null } }),
    prisma.customer.count({ where: { direferensikanOlehId: c.id } }),
  ]);
  res.json({
    profil: profilOut(c), progres: progresTier(c, s), pengali: s['BR-15'][c.tier],
    tiketAktif: tiketAktif.map(tiketRingkas), penawaran: penawaran.map(penawaranOut), notifikasi: notif, belumDibaca, riwayatPoin: riwayat,
    mulai: { jumlahTransaksi, jumlahReferral },
  });
}));

// ---------- Profil (FR-A5, FR-A9, FR-F10, BR-30) ----------
r.get('/profil', ah(async (req, res) => {
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const jumlahReferral = await prisma.customer.count({ where: { direferensikanOlehId: c.id } });
  res.json({ profil: profilOut(c), jumlahReferral });
}));

async function simpanWhatsapp(tx, c, raw) {
  if (raw === undefined) return { jumlah: 0, poin: 0 };
  if (raw === '' || raw === null) { await tx.customer.update({ where: { id: c.id }, data: { noWhatsapp: null } }); return { jumlah: 0, poin: 0 }; }
  const wa = normalizeWa(raw);
  if (!wa) throw bad('Nomor WhatsApp tidak valid');
  if (wa === c.noWhatsapp) return { jumlah: 0, poin: 0 };
  const lain = await tx.customer.findUnique({ where: { noWhatsapp: wa } });
  if (lain && lain.id !== c.id) throw bad('Nomor WhatsApp sudah dipakai akun lain');
  const u = await tx.customer.update({ where: { id: c.id }, data: { noWhatsapp: wa } });
  await hubungkanTiket(tx, u);
  return hubungkanWhatsapp(tx, c.id, wa);
}

r.patch('/profil', ah(async (req, res) => {
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const data = {};
  if (req.body.nama !== undefined) { const n = String(req.body.nama).trim(); if (!n) throw bad('Nama wajib diisi'); data.nama = n; }
  if (req.body.passwordBaru) {
    if (req.body.passwordBaru.length < 8) throw bad('Password minimal 8 karakter');
    if (c.passwordHash && !(await bcrypt.compare(String(req.body.passwordLama || ''), c.passwordHash))) throw bad('Password lama salah');
    data.passwordHash = await bcrypt.hash(req.body.passwordBaru, 10);
  }
  if (req.body.lengkapi) data.profilLengkap = true;
  const hasil = await withTx(async (tx) => {
    if (Object.keys(data).length) await tx.customer.update({ where: { id: c.id }, data });
    const h = await simpanWhatsapp(tx, c, req.body.noWhatsapp);
    await logAktivitas(pelaku(req), 'mengubah profil', 'Customer', c.id, { field: [...Object.keys(data).filter((k) => k !== 'passwordHash'), ...(data.passwordHash ? ['password'] : []), ...(req.body.noWhatsapp !== undefined ? ['noWhatsapp'] : [])] }, tx);
    return h;
  });
  const u = await prisma.customer.findUnique({ where: { id: c.id } });
  res.json({ profil: profilOut(u), terhubung: hasil });
}));

r.patch('/preferensi', ah(async (req, res) => {
  const data = {};
  for (const k of ['berlanggananEmail', 'emailTransaksional']) if (typeof req.body[k] === 'boolean') data[k] = req.body[k];
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const u = await prisma.customer.update({ where: { id: c.id }, data });
  await logAktivitas(pelaku(req), 'mengubah preferensi notifikasi', 'Customer', c.id, { sebelum: { berlanggananEmail: c.berlanggananEmail, emailTransaksional: c.emailTransaksional }, sesudah: data });
  res.json({ profil: profilOut(u) });
}));

r.post('/hapus-akun', ah(async (req, res) => {
  const s = await getSettings();
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  if (c.hapusAkunDimintaPada) return res.json({ ok: true, dimintaPada: c.hapusAkunDimintaPada });
  const u = await prisma.customer.update({ where: { id: c.id }, data: { hapusAkunDimintaPada: new Date() } });
  await notifyUsers({ role: 'ADMIN' }, { jenis: 'akun', judul: 'Permintaan hapus akun', isi: `${c.nama} meminta akunnya dihapus. Proses paling lambat ${s['BR-30']} hari.`, tautan: `/admin/customer/${c.id}` });
  await logAktivitas(pelaku(req), 'meminta hapus akun', 'Customer', c.id);
  res.json({ ok: true, dimintaPada: u.hapusAkunDimintaPada, batasHari: s['BR-30'] });
}));

r.post('/hapus-akun/batal', ah(async (req, res) => {
  await prisma.customer.update({ where: { id: req.user.id }, data: { hapusAkunDimintaPada: null } });
  await logAktivitas(pelaku(req), 'membatalkan permintaan hapus akun', 'Customer', req.user.id);
  res.json({ ok: true });
}));

// ---------- Poin dan benefit (FR-E) ----------
async function kuotaTerpakai(customerId, b) {
  if (!b.kuotaPerCustomer) return 0;
  const where = { customerId, benefitId: b.id, status: { not: 'DIBATALKAN' } };
  if (b.periodeKuota === 'TAHUNAN') {
    const y = wibYear();
    where.dibuatPada = { gte: new Date(Date.UTC(y, 0, 1) - 7 * HOUR), lt: new Date(Date.UTC(y + 1, 0, 1) - 7 * HOUR) };
  }
  return prisma.penukaran.count({ where });
}

r.get('/poin', ah(async (req, res) => {
  const s = await getSettings();
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  const [riwayat, benefits, penukaran] = await Promise.all([
    prisma.riwayatPoin.findMany({ where: { customerId: c.id }, orderBy: { id: 'desc' }, take: 100 }),
    prisma.benefit.findMany({ where: { status: 'AKTIF' }, orderBy: { poinDibutuhkan: 'asc' } }),
    prisma.penukaran.findMany({ where: { customerId: c.id }, include: { benefit: true }, orderBy: { id: 'desc' } }),
  ]);
  const katalog = [];
  for (const b of benefits) {
    const terpakai = await kuotaTerpakai(c.id, b);
    let alasan = null;
    if (b.khususTier && TIER_RANK[c.tier] < TIER_RANK[b.khususTier]) alasan = `Khusus ${b.khususTier[0] + b.khususTier.slice(1).toLowerCase()}`;
    else if (b.kuotaPerCustomer && terpakai >= b.kuotaPerCustomer) alasan = b.periodeKuota === 'TAHUNAN' ? 'Kuota tahun ini habis' : 'Kuota habis';
    else if (c.saldoPoin < b.poinDibutuhkan) alasan = `Kurang ${b.poinDibutuhkan - c.saldoPoin} poin`;
    katalog.push({ ...b, kuotaTerpakai: terpakai, bisaDitukar: !alasan, alasan });
  }
  res.json({ profil: profilOut(c), progres: progresTier(c, s), pengali: s['BR-15'], batasTier: s['BR-10'], riwayat, katalog, penukaran });
}));

r.post('/tukar', ah(async (req, res) => {
  const s = await getSettings();
  const b = await prisma.benefit.findUnique({ where: { id: int(req.body.benefitId) } });
  if (!b || b.status !== 'AKTIF') throw notFound('Benefit tidak tersedia');
  const p = await withTx(async (tx) => {
    const c = await tx.customer.findUnique({ where: { id: req.user.id } });
    if (b.khususTier && TIER_RANK[c.tier] < TIER_RANK[b.khususTier]) throw bad('Benefit ini khusus tier ' + b.khususTier);
    if (b.kuotaPerCustomer && (await kuotaTerpakai(c.id, b)) >= b.kuotaPerCustomer) throw bad('Kuota penukaran benefit ini sudah habis');
    if (c.saldoPoin < b.poinDibutuhkan) throw bad('Saldo poin tidak cukup');
    let kode;
    do kode = 'UNI-' + randomCode(6); while (await tx.penukaran.findUnique({ where: { kode } }));
    const pen = await tx.penukaran.create({ data: { customerId: c.id, benefitId: b.id, poin: b.poinDibutuhkan, kode, berlakuSampai: addDays(new Date(), s['BR-21']) } });
    await ubahPoin(tx, c.id, -b.poinDibutuhkan, 'PENUKARAN', pen.id, `Tukar ${b.nama}`);
    await notifyCustomer(c.id, { jenis: 'poin', judul: `Kode ${kode} siap dipakai`, isi: `${b.nama} · berlaku ${s['BR-21']} hari.`, tautan: '/poin',
      email: `<h2>Penukaran berhasil</h2><p>Kode <b>${kode}</b> untuk ${b.nama}. Tunjukkan ke CS saat transaksi. Berlaku sampai ${pen.berlakuSampai.toLocaleDateString('id-ID')}.</p>` }, tx);
    await logAktivitas(pelaku(req), 'menukar poin', 'Penukaran', kode, { benefit: b.nama, poin: b.poinDibutuhkan }, tx);
    return pen;
  });
  res.json({ penukaran: p });
}));

// ---------- Klaim pesanan marketplace (FR-D4) ----------
r.get('/klaim', ah(async (req, res) => {
  const [klaim, transaksi] = await Promise.all([
    prisma.klaimPesanan.findMany({ where: { customerId: req.user.id }, orderBy: { id: 'desc' } }),
    prisma.transaksi.findMany({ where: { customerId: req.user.id }, orderBy: { tanggal: 'desc' } }),
  ]);
  res.json({ klaim, transaksi });
}));

r.post('/klaim', ah(async (req, res) => {
  const kanal = req.body.kanal;
  if (!['SHOPEE', 'TIKTOK_SHOP'].includes(kanal)) throw bad('Pilih Shopee atau TikTok Shop');
  const nomorPesanan = String(req.body.nomorPesanan || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{6,30}$/.test(nomorPesanan)) throw bad('Nomor pesanan tidak valid');
  const ada = await prisma.klaimPesanan.findFirst({ where: { customerId: req.user.id, kanal, nomorPesanan, status: { in: ['MENUNGGU', 'BERHASIL'] } } });
  if (ada) throw bad('Nomor pesanan ini sudah kamu klaim');
  const hasil = await withTx(async (tx) => {
    const k = await tx.klaimPesanan.create({ data: { customerId: req.user.id, kanal, nomorPesanan } });
    const h = await prosesKlaim(tx, k);
    await logAktivitas(pelaku(req), 'mengklaim pesanan', 'KlaimPesanan', k.id, { kanal, nomorPesanan, status: h.status }, tx);
    return { klaim: await tx.klaimPesanan.findUnique({ where: { id: k.id } }), ...h };
  });
  const s = await getSettings();
  const pesan = hasil.status === 'BERHASIL' ? `Berhasil! ${hasil.jumlah} pesanan terhubung, +${hasil.poin} poin.`
    : hasil.status === 'GAGAL' ? hasil.catatan
    : `Pesanan belum ada di data ${KANAL_LABEL[kanal]} kami. Klaim menunggu impor berikutnya (paling lama ${s['BR-22']} hari).`;
  res.json({ ...hasil, pesan });
}));

// ---------- Penawaran (FR-F, BR-24, BR-26, BR-29) ----------
function penawaranOut(p) {
  const c = p.campaign;
  return {
    id: p.id, status: p.status, dikirimPada: p.dikirimPada, berlakuSampai: p.berlakuSampai, diklaimPada: p.diklaimPada,
    judul: c.materiJudul || c.nama, isi: c.materiIsi, jenisPenawaran: c.jenisPenawaran, brand: c.brandTarget, reaktivasi: c.jenis === 'REAKTIVASI',
    kodeVoucher: p.status === 'DIKLAIM' ? p.kodeVoucher : null, dipakaiPada: p.dipakaiPada, poinEkstra: c.poinEkstra, poinEkstraMasuk: Boolean(p.transaksiPoinEkstraId),
  };
}
r.get('/penawaran', ah(async (req, res) => {
  const list = await prisma.penawaran.findMany({ where: wherePenawaranTerlihat(req.user.id), include: { campaign: true }, orderBy: { dikirimPada: 'desc' } });
  const lengkap = [];
  for (const p of list) lengkap.push(await pastikanKodeVoucher(p)); // penawaran lama yang diklaim sebelum ada kode unik
  res.json({ penawaran: lengkap.map(penawaranOut) });
}));
r.post('/penawaran/:id/klaim', ah(async (req, res) => {
  const p = await prisma.penawaran.findFirst({ where: { id: int(req.params.id), ...wherePenawaranTerlihat(req.user.id) }, include: { campaign: true } });
  if (!p) throw notFound('Penawaran tidak ditemukan');
  if (p.status === 'DIKLAIM') return res.json({ penawaran: penawaranOut(await pastikanKodeVoucher(p)) });
  if (p.status === 'KEDALUWARSA' || p.berlakuSampai < new Date()) throw bad('Penawaran sudah kedaluwarsa');
  const u = await pastikanKodeVoucher(await prisma.penawaran.update({ where: { id: p.id }, data: { status: 'DIKLAIM', diklaimPada: new Date() }, include: { campaign: true } }));
  await logAktivitas(pelaku(req), 'mengklaim penawaran', 'Penawaran', p.id, { campaign: p.campaign.nama });
  res.json({ penawaran: penawaranOut(u) });
}));

// ---------- Tiket saya (FR-C8, FR-C10) ----------
function tiketRingkas(t) {
  return { id: t.id, nomorTiket: t.nomorTiket, judul: t.judul, kategori: t.kategori, kategoriLabel: KATEGORI_LABEL[t.kategori], status: t.status, brand: t.brand,
    nomorPesanan: t.nomorPesanan, batasWaktu: t.batasWaktu, dibuatPada: t.dibuatPada, ditutupPada: t.ditutupPada, skorPenilaian: t.skorPenilaian };
}
r.get('/tiket', ah(async (req, res) => {
  const selesai = req.query.tab === 'selesai';
  const list = await prisma.tiket.findMany({ where: { customerId: req.user.id, status: selesai ? 'SELESAI' : { not: 'SELESAI' } }, orderBy: { dibuatPada: 'desc' } });
  const [aktif, jmlSelesai] = await Promise.all([
    prisma.tiket.count({ where: { customerId: req.user.id, status: { not: 'SELESAI' } } }),
    prisma.tiket.count({ where: { customerId: req.user.id, status: 'SELESAI' } }),
  ]);
  res.json({ tiket: list.map(tiketRingkas), jumlah: { aktif, selesai: jmlSelesai } });
}));
async function tiketSaya(req) {
  const t = await prisma.tiket.findFirst({ where: { id: int(req.params.id), customerId: req.user.id }, include: { pesan: { where: { catatanInternal: false }, orderBy: { id: 'asc' } }, ditanganiOleh: { select: { nama: true } } } });
  if (!t) throw notFound('Tiket tidak ditemukan');
  return t;
}
r.get('/tiket/:id', ah(async (req, res) => {
  const t = await tiketSaya(req);
  res.json({ tiket: { ...tiketRingkas(t), solusi: t.solusi, komentarPenilaian: t.komentarPenilaian, penangan: t.ditanganiOleh?.nama || null,
    pesan: t.pesan.map((p) => ({ id: p.id, pengirimTipe: p.pengirimTipe, pengirimNama: p.pengirimNama, isi: p.isi, dibuatPada: p.dibuatPada })) } });
}));
r.post('/tiket/:id/balas', ah(async (req, res) => {
  const t = await tiketSaya(req);
  const isi = String(req.body.isi || '').trim();
  if (!isi) throw bad('Pesan kosong');
  if (isi.length > 2000) throw bad('Pesan maksimal 2000 karakter');
  if (t.status === 'SELESAI') throw bad('Tiket sudah selesai. Buat tiket baru lewat Uni Bot bila masih ada kendala.');
  const p = await prisma.pesanTiket.create({ data: { tiketId: t.id, pengirimTipe: 'CUSTOMER', pengirimId: req.user.id, pengirimNama: req.user.nama, isi } });
  const target = t.ditanganiOlehId ? { id: t.ditanganiOlehId } : { role: 'CS' };
  await notifyUsers(target, { jenis: 'tiket', judul: `Balasan customer ${t.nomorTiket}`, isi: isi.slice(0, 100), tautan: `/cs/tiket/${t.id}` });
  res.json({ pesan: p });
}));
r.post('/tiket/:id/nilai', ah(async (req, res) => {
  const t = await tiketSaya(req);
  const skor = int(req.body.skor);
  if (t.status !== 'SELESAI') throw bad('Tiket belum selesai');
  if (t.skorPenilaian) throw bad('Tiket sudah dinilai');
  if (!(skor >= 1 && skor <= 5)) throw bad('Skor 1 sampai 5');
  await prisma.tiket.update({ where: { id: t.id }, data: { skorPenilaian: skor, komentarPenilaian: String(req.body.komentar || '').slice(0, 500) || null } });
  await logAktivitas(pelaku(req), 'menilai tiket', 'Tiket', t.nomorTiket, { skor });
  res.json({ ok: true });
}));

export default r;
