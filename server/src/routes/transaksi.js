import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireStaff, requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { normalizeWa, randomCode, KANAL_LABEL } from '../lib/util.js';
import { hubungkanTransaksi, batalkanTransaksi, withTx } from '../services/poin.js';
import { cocokkanKlaimTertunda } from '../services/linking.js';

const r = Router();
r.use(requireStaff());
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

r.get('/', ah(async (req, res) => {
  const q = req.query;
  const where = {};
  if (q.kanal) where.kanal = q.kanal;
  if (q.brand) where.brand = q.brand;
  if (q.klaim) where.statusKlaim = q.klaim;
  if (q.batal === '1') where.dibatalkanPada = { not: null };
  if (q.cari) where.OR = [{ nomorPesanan: { contains: q.cari, mode: 'insensitive' } }, { usernameMarketplace: { contains: q.cari, mode: 'insensitive' } }, { noWhatsapp: { contains: q.cari } }, { produk: { contains: q.cari, mode: 'insensitive' } }];
  const perHalaman = 25;
  const total = await prisma.transaksi.count({ where });
  const jumlahHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const halaman = Math.min(Math.max(1, Number(q.halaman) || 1), jumlahHalaman);
  const list = await prisma.transaksi.findMany({ where, orderBy: { tanggal: 'desc' }, skip: (halaman - 1) * perHalaman, take: perHalaman, include: { customer: { select: { id: true, nama: true } } } });
  const batch = await prisma.batchImpor.findMany({ orderBy: { waktu: 'desc' }, take: 10, include: { diimporOleh: { select: { nama: true } } } });
  res.json({ transaksi: list, batch, total, halaman, jumlahHalaman });
}));

// FR-D1: CS mencatat transaksi WhatsApp; terhubung otomatis lewat nomor WhatsApp (FR-D11).
r.post('/whatsapp', ah(async (req, res) => {
  const b = req.body;
  if (!['UNI_SMILES', 'UNI_GIFT_STUDIO'].includes(b.brand)) throw bad('Pilih brand');
  const wa = normalizeWa(b.noWhatsapp);
  if (!wa) throw bad('Nomor WhatsApp tidak valid');
  const nilai = int(b.nilai);
  if (!(nilai > 0)) throw bad('Nilai transaksi harus lebih dari 0');
  const tanggal = b.tanggal ? new Date(b.tanggal) : new Date();
  if (Number.isNaN(tanggal.getTime()) || tanggal > new Date(Date.now() + 60e3)) throw bad('Tanggal tidak valid');
  const nomorPesanan = String(b.nomorPesanan || '').trim().toUpperCase() || `WA-${tanggal.toISOString().slice(2, 10).replace(/-/g, '')}-${randomCode(4)}`;
  if (await prisma.transaksi.findUnique({ where: { kanal_nomorPesanan: { kanal: 'WHATSAPP', nomorPesanan } } })) throw bad('Nomor pesanan sudah tercatat');
  const hasil = await withTx(async (tx) => {
    const t = await tx.transaksi.create({ data: { kanal: 'WHATSAPP', brand: b.brand, nomorPesanan, noWhatsapp: wa, produk: b.produk?.trim() || null, nilai, tanggal } });
    const c = await tx.customer.findUnique({ where: { noWhatsapp: wa } });
    let h = { jumlah: 0, poin: 0 };
    if (c && !c.hapusAkunDiprosesPada) h = await hubungkanTransaksi(tx, c.id, [t]);
    await logAktivitas(actorOf(req), 'mencatat transaksi WhatsApp', 'Transaksi', nomorPesanan, { nilai, terhubung: Boolean(c) }, tx);
    return { transaksi: await tx.transaksi.findUnique({ where: { id: t.id } }), customer: c ? { id: c.id, nama: c.nama } : null, poin: h.poin };
  });
  res.json(hasil);
}));

// ---------- Impor Shopee / TikTok Shop (FR-D2, FR-D3) ----------
const KOLOM = {
  nomorPesanan: ['no. pesanan', 'no pesanan', 'nomor pesanan', 'order id', 'order no', 'id pesanan'],
  status: ['status pesanan', 'order status', 'status'],
  username: ['username (pembeli)', 'username pembeli', 'buyer username', 'username', 'buyer'],
  produk: ['nama produk', 'product name', 'produk'],
  nilai: ['total pembayaran', 'order amount', 'total', 'jumlah', 'nilai', 'order total'],
  tanggal: ['waktu pesanan dibuat', 'created time', 'order created time', 'tanggal', 'waktu pesanan', 'order date'],
};
const SELESAI = ['selesai', 'completed', 'complete', 'delivered', 'pesanan selesai'];
function cariKolom(header) {
  const map = {};
  const norm = header.map((h) => String(h || '').trim().toLowerCase());
  for (const [k, alias] of Object.entries(KOLOM)) {
    const i = norm.findIndex((h) => alias.includes(h));
    if (i >= 0) map[k] = i;
  }
  return map;
}
function angka(v) {
  if (typeof v === 'number') return Math.round(v);
  const s = String(v || '').replace(/rp|idr|\s/gi, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Math.round(Number(s.replace(/\./g, '').replace(',', '.')));
  return Math.round(Number(s.replace(/,/g, '')));
}
function tanggalDari(v) {
  if (v instanceof Date) return v;
  if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); return new Date(Date.UTC(d.y, d.m - 1, d.d, d.H - 7, d.M, d.S)); }
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], (+m[4] || 0) - 7, +m[5] || 0, +m[6] || 0));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 7, +m[5] || 0, +m[6] || 0));
  return new Date(NaN);
}

async function parseFile(file, kanal) {
  if (!file) throw bad('Pilih file .xlsx atau .csv');
  if (!/\.(xlsx|xls|csv)$/i.test(file.originalname)) throw bad('Format file harus .xlsx atau .csv');
  if (!['SHOPEE', 'TIKTOK_SHOP'].includes(kanal)) throw bad('Pilih kanal Shopee atau TikTok Shop');
  let wb;
  try { wb = XLSX.read(file.buffer, { type: 'buffer', cellDates: true, raw: false }); } catch { throw bad('File tidak bisa dibaca'); }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
  const hi = rows.findIndex((row) => Object.keys(cariKolom(row)).length >= 3);
  if (hi < 0) throw bad('Kolom wajib tidak ditemukan (nomor pesanan, status, nilai, tanggal)');
  const k = cariKolom(rows[hi]);
  for (const w of ['nomorPesanan', 'status', 'nilai', 'tanggal']) if (k[w] === undefined) throw bad(`Kolom "${KOLOM[w][0]}" tidak ditemukan`);
  const dataRows = rows.slice(hi + 1).filter((row) => row.some((c) => String(c).trim() !== ''));
  const nomorList = dataRows.map((row) => String(row[k.nomorPesanan]).trim().toUpperCase());
  const ada = new Set((await prisma.transaksi.findMany({ where: { kanal, nomorPesanan: { in: nomorList } }, select: { nomorPesanan: true } })).map((t) => t.nomorPesanan));
  const seen = new Set();
  const hasil = dataRows.map((row, i) => {
    const baris = hi + i + 2;
    const nomorPesanan = nomorList[i];
    const status = String(row[k.status]).trim();
    const item = { baris, nomorPesanan, status, username: k.username !== undefined ? String(row[k.username]).trim().toLowerCase() || null : null, produk: k.produk !== undefined ? String(row[k.produk]).trim() || null : null, nilai: angka(row[k.nilai]), tanggal: tanggalDari(row[k.tanggal]) };
    if (!nomorPesanan) return { ...item, hasil: 'gagal', alasan: 'Nomor pesanan kosong' };
    if (!SELESAI.includes(status.toLowerCase())) return { ...item, hasil: 'dilewati', alasan: `Status "${status}" bukan selesai` };
    if (ada.has(nomorPesanan) || seen.has(nomorPesanan)) return { ...item, hasil: 'dilewati', alasan: 'Duplikat, sudah tercatat' };
    if (!(item.nilai > 0)) return { ...item, hasil: 'gagal', alasan: 'Nilai tidak valid' };
    if (Number.isNaN(item.tanggal.getTime())) return { ...item, hasil: 'gagal', alasan: 'Tanggal tidak valid' };
    seen.add(nomorPesanan);
    return { ...item, hasil: 'valid' };
  });
  return hasil;
}
const ringkas = (h) => ({ jumlahBaris: h.length, valid: h.filter((x) => x.hasil === 'valid').length, dilewati: h.filter((x) => x.hasil === 'dilewati').length, gagal: h.filter((x) => x.hasil === 'gagal').length });

r.post('/impor/pratinjau', requireAdmin, upload.single('file'), ah(async (req, res) => {
  const h = await parseFile(req.file, req.body.kanal);
  res.json({ ...ringkas(h), baris: h.slice(0, 200) });
}));

r.post('/impor', requireAdmin, upload.single('file'), ah(async (req, res) => {
  const { kanal, brand } = req.body;
  if (!['UNI_SMILES', 'UNI_GIFT_STUDIO'].includes(brand)) throw bad('Pilih brand');
  const h = await parseFile(req.file, kanal);
  const valid = h.filter((x) => x.hasil === 'valid');
  const sum = ringkas(h);
  const batch = await prisma.batchImpor.create({ data: {
    kanal, namaFile: req.file.originalname, jumlahBaris: sum.jumlahBaris, berhasil: sum.valid, dilewati: sum.dilewati, gagal: sum.gagal,
    ringkasanError: h.filter((x) => x.hasil !== 'valid').slice(0, 200).map((x) => ({ baris: x.baris, nomorPesanan: x.nomorPesanan, hasil: x.hasil, alasan: x.alasan })), diimporOlehId: req.user.id,
  } });
  await prisma.transaksi.createMany({ data: valid.map((x) => ({ kanal, brand, nomorPesanan: x.nomorPesanan, usernameMarketplace: x.username, produk: x.produk, nilai: x.nilai, tanggal: x.tanggal, batchImporId: batch.id })), skipDuplicates: true });
  // FR-D5: username marketplace yang sudah terhubung ke akun → transaksi baru otomatis terhubung.
  const baru = await prisma.transaksi.findMany({ where: { batchImporId: batch.id, usernameMarketplace: { not: null } } });
  const perUser = new Map();
  for (const t of baru) { const l = perUser.get(t.usernameMarketplace) || []; l.push(t); perUser.set(t.usernameMarketplace, l); }
  let otomatis = 0;
  for (const [username, list] of perUser) {
    const lama = await prisma.transaksi.findFirst({ where: { kanal, usernameMarketplace: username, customerId: { not: null } } });
    if (lama) { const r2 = await withTx((tx) => hubungkanTransaksi(tx, lama.customerId, list)); otomatis += r2.jumlah; }
  }
  const klaimCocok = await cocokkanKlaimTertunda();
  await logAktivitas(actorOf(req), 'mengimpor transaksi', 'BatchImpor', batch.id, { kanal: KANAL_LABEL[kanal], file: req.file.originalname, ...sum, otomatis, klaimCocok });
  res.json({ batch, ...sum, otomatis, klaimCocok });
}));

r.get('/batch/:id', ah(async (req, res) => {
  const b = await prisma.batchImpor.findUnique({ where: { id: int(req.params.id) }, include: { diimporOleh: { select: { nama: true } } } });
  if (!b) throw notFound();
  res.json({ batch: b });
}));

// FR-D9: pembatalan transaksi oleh Admin.
r.post('/:id/batal', requireAdmin, ah(async (req, res) => {
  const t = await withTx((tx) => batalkanTransaksi(tx, int(req.params.id)));
  if (!t) throw bad('Transaksi tidak ditemukan atau sudah dibatalkan');
  await logAktivitas(actorOf(req), 'membatalkan transaksi', 'Transaksi', t.nomorPesanan, { poinDikurangi: t.poinDiberikan, alasan: req.body.alasan || null });
  res.json({ ok: true });
}));

export default r;
