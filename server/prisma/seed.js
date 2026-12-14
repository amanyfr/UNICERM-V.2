// Data contoh UNICeRM (NFR-06: data dummy, bukan data customer asli).
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.DISABLE_CRON = '1';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db.js';
import { randomCode, randomToken } from '../src/lib/util.js';
import { addDays, addHours, DAY } from '../src/lib/time.js';
import { ubahPoin, hubungkanTransaksi, withTx } from '../src/services/poin.js';
import { buatTiket } from '../src/services/tiket.js';
import { jobHarian } from '../src/jobs/index.js';
import { clearSettingsCache } from '../src/lib/settings.js';

let seed = 20261214;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const NOW = new Date();
const hariLalu = (n, jam = 10) => { const d = new Date(NOW.getTime() - n * DAY); d.setUTCHours(jam - 7, Math.floor(rnd() * 60), 0, 0); return d; };

async function kosongkan() {
  const tabel = ['log_aktivitas', 'notifikasi', 'penawaran', 'campaign', 'penukaran', 'benefit', 'riwayat_poin', 'pesan_tiket', 'tiket', 'klaim_pesanan', 'transaksi', 'batch_impor',
    'pesan_chat', 'leads', 'sesi_chat', 'basis_pengetahuan', 'token_atur_ulang_password', 'customers', 'users', 'pengaturan', 'job_run'];
  await prisma.$executeRawUnsafe(`TRUNCATE ${tabel.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`);
}

const PRODUK_GIFT = ['Hampers Lebaran Classic', 'Custom Mug Couple', 'Gift Box Wisuda', 'Bucket Snack Mini', 'Hampers Natal Premium', 'Kado Ulang Tahun Custom', 'Tumbler Grafir Nama', 'Paket Seserahan Mini', 'Bouquet Bunga Kering'];
const PRODUK_SMILES = ['Photobooth Wedding 3 jam', 'Photobooth Corporate 4 jam', 'Photobooth Ulang Tahun 2 jam', 'Photobooth Wisuda 3 jam', 'Add-on Cetak Unlimited'];

async function main() {
  await kosongkan();
  clearSettingsCache();
  console.log('• staf');
  const pw = (p) => bcrypt.hash(p, 10);
  const admin = await prisma.user.create({ data: { nama: 'Admin', username: 'admin', email: 'admin@uniinside.id', role: 'ADMIN', passwordHash: await pw('admin12345') } });
  const dewi = await prisma.user.create({ data: { nama: 'CS 1', username: 'cs1', email: 'cs1@uniinside.id', role: 'CS', passwordHash: await pw('cs123456') } });
  const raka = await prisma.user.create({ data: { nama: 'CS 2', username: 'cs2', email: 'cs2@uniinside.id', role: 'CS', passwordHash: await pw('cs123456') } });

  console.log('• basis pengetahuan');
  const KB = [
    ['UNI_GIFT_STUDIO', 'Pengiriman', 'Berapa lama pengiriman hampers?', 'Pesanan hampers diproses 1–2 hari kerja, lalu dikirim lewat kurir pilihan. Untuk area Jabodetabek bisa same day bila dipesan sebelum pukul 12.00 WIB.'],
    ['UNI_GIFT_STUDIO', 'Produk', 'Apakah bisa custom nama di hampers atau mug?', 'Bisa. Custom nama atau ucapan gratis untuk semua hampers dan mug. Kirim teks custom lewat catatan pesanan atau WhatsApp setelah order.'],
    ['UNI_GIFT_STUDIO', 'Produk', 'Berapa harga hampers?', 'Hampers mulai Rp150.000 (Bucket Snack Mini) sampai Rp1.200.000 (Hampers Premium). Katalog lengkap ada di Shopee dan TikTok Shop Uni Gift Studio.'],
    ['UNI_GIFT_STUDIO', 'Pemesanan', 'Pesan di mana saja?', 'Kamu bisa pesan lewat WhatsApp admin, Shopee, atau TikTok Shop Uni Gift Studio. Semua transaksi bisa dapat poin UNICeRM.'],
    ['UNI_GIFT_STUDIO', 'Kebijakan komplain', 'Bagaimana jika produk rusak atau salah kirim?', 'Kirim foto atau video unboxing dalam 2×24 jam setelah barang diterima. Kami kirim ulang produk pengganti gratis atau refund penuh sesuai pilihanmu.'],
    ['UNI_GIFT_STUDIO', 'Kebijakan komplain', 'Bagaimana kebijakan refund?', 'Refund diproses 3–5 hari kerja ke rekening atau saldo marketplace setelah komplain disetujui. Ongkir pengembalian ditanggung Uni Gift Studio.'],
    ['UNI_GIFT_STUDIO', 'Kebijakan komplain', 'Pesanan terlambat sampai', 'Bila pesanan melewati estimasi kirim, kami bantu lacak ke kurir dan memberi voucher ongkir untuk pesanan berikutnya.'],
    ['UNI_GIFT_STUDIO', 'Poin', 'Bagaimana cara dapat poin?', 'Setiap belanja Rp1.000 = 1 poin (dikali pengali tier). Transaksi WhatsApp tercatat otomatis lewat nomor WA di profil; pesanan Shopee/TikTok Shop diklaim di menu Klaim pesanan.'],
    ['UNI_SMILES', 'Paket', 'Berapa harga sewa photobooth?', 'Paket photobooth mulai Rp2.500.000 untuk 2 jam (ulang tahun), Rp3.500.000 untuk 3 jam (wedding/wisuda), dan Rp4.500.000 untuk 4 jam corporate. Semua sudah termasuk cetak unlimited dan crew.'],
    ['UNI_SMILES', 'Paket', 'Apa saja yang termasuk dalam paket photobooth?', 'Kamera DSLR, lampu studio, backdrop pilihan, properti, cetak foto unlimited 4R, softcopy via QR, dan 2 crew.'],
    ['UNI_SMILES', 'Pemesanan', 'Berapa lama sebelum acara harus booking?', 'Disarankan booking minimal 2 minggu sebelum acara. DP 30% untuk mengunci tanggal, pelunasan H-3.'],
    ['UNI_SMILES', 'Area', 'Area layanan photobooth di mana saja?', 'Jabodetabek tanpa biaya transport. Bandung dan sekitarnya dikenakan biaya transport Rp500.000.'],
    ['UNI_SMILES', 'Kebijakan komplain', 'Crew photobooth terlambat atau alat bermasalah', 'Bila crew terlambat lebih dari 30 menit atau alat bermasalah, durasi diganti penuh dan kamu mendapat potongan 10% dari total paket.'],
    ['UNI_SMILES', 'Kebijakan komplain', 'Bagaimana kebijakan reschedule dan pembatalan?', 'Reschedule gratis 1 kali paling lambat H-7. Pembatalan sebelum H-14 DP kembali 50%; setelah itu DP hangus.'],
    ['UNI_SMILES', 'Kebijakan komplain', 'Hasil foto tidak terkirim', 'Softcopy dikirim maksimal 2×24 jam setelah acara. Bila belum terima, kami kirim ulang link Google Drive dalam 1 jam setelah laporan.'],
    ['UNI_SMILES', 'Poin', 'Apakah sewa photobooth dapat poin?', 'Ya. Setiap transaksi Uni-Smiles yang tercatat lewat WhatsApp mendapat poin, dan poin bisa ditukar benefit di kedua brand.'],
  ];
  await prisma.basisPengetahuan.createMany({ data: KB.map(([brand, kategori, pertanyaan, jawaban]) => ({ brand, kategori, pertanyaan, jawaban })) });

  console.log('• benefit');
  await prisma.benefit.createMany({ data: [
    { nama: 'Voucher Rp25.000 Uni Gift Studio', deskripsi: 'Potongan Rp25.000 untuk pesanan apa pun di Uni Gift Studio.', brand: 'UNI_GIFT_STUDIO', poinDibutuhkan: 250 },
    { nama: 'Gratis custom kartu ucapan premium', deskripsi: 'Kartu ucapan hardcover dengan nama custom.', brand: 'UNI_GIFT_STUDIO', poinDibutuhkan: 120 },
    { nama: 'Tambahan 30 menit photobooth', deskripsi: 'Perpanjangan durasi 30 menit untuk satu acara.', brand: 'UNI_SMILES', poinDibutuhkan: 400, kuotaPerCustomer: 2, periodeKuota: 'TAHUNAN' },
    { nama: 'Backdrop premium gratis', deskripsi: 'Upgrade ke backdrop bunga atau neon tanpa biaya.', brand: 'UNI_SMILES', poinDibutuhkan: 600, khususTier: 'SILVER' },
    { nama: 'Voucher Rp100.000 semua brand', deskripsi: 'Berlaku di Uni-Smiles dan Uni Gift Studio.', brand: 'SEMUA', poinDibutuhkan: 900, khususTier: 'GOLD', kuotaPerCustomer: 1, periodeKuota: 'TAHUNAN' },
    { nama: 'Free ongkir Jabodetabek', deskripsi: 'Gratis ongkir untuk satu pesanan hampers.', brand: 'UNI_GIFT_STUDIO', poinDibutuhkan: 150 },
  ] });

  console.log('• customer & transaksi');
  // [nama, username, email, wa, hariDaftar, transaksi: [[kanal, brand, hariLalu, nilai]], mpUser]
  const NAMA = ['Rina Kartika', 'Budi Santoso', 'Sari Wulandari', 'Andi Wijaya', 'Maya Putri', 'Fajar Nugroho', 'Intan Permata', 'Dimas Saputra', 'Laras Ayu', 'Yoga Pranata',
    'Nadia Rahma', 'Bayu Aditya', 'Citra Dewi', 'Hendra Gunawan', 'Putri Amelia', 'Rizky Ramadhan', 'Tika Anggraini', 'Galih Prakoso', 'Wulan Sari', 'Arif Hidayat',
    'Dinda Kirana', 'Eko Prasetyo', 'Fitri Handayani', 'Gilang Mahesa', 'Hana Safitri', 'Irfan Maulana', 'Jihan Aulia', 'Kevin Saputra', 'Lina Marlina', 'Miko Firmansyah',
    'Nisa Azzahra', 'Oki Setiawan', 'Prita Maharani', 'Reza Fahlevi', 'Salsa Bila', 'Teguh Wibowo'];
  const profil = [];
  for (let i = 0; i < NAMA.length; i++) {
    const nama = NAMA[i];
    const [a, b] = nama.toLowerCase().split(' ');
    const pola = i === 0 ? 'rina' : ['loyal', 'loyal', 'reguler', 'berisiko', 'tidak', 'baru', 'prospek', 'reguler', 'loyal'][i % 9];
    const hariDaftar = { rina: 240, loyal: 200 + Math.floor(rnd() * 150), reguler: 90 + Math.floor(rnd() * 120), berisiko: 160 + Math.floor(rnd() * 60), tidak: 220 + Math.floor(rnd() * 100), baru: 5 + Math.floor(rnd() * 20), prospek: 3 + Math.floor(rnd() * 60) }[pola];
    let trx = [];
    const brandUtama = rnd() < 0.3 ? 'UNI_SMILES' : 'UNI_GIFT_STUDIO';
    const buat = (hari) => {
      const brand = rnd() < 0.8 ? brandUtama : (brandUtama === 'UNI_SMILES' ? 'UNI_GIFT_STUDIO' : 'UNI_SMILES');
      const kanal = brand === 'UNI_SMILES' ? 'WHATSAPP' : pick(['WHATSAPP', 'SHOPEE', 'TIKTOK_SHOP', 'WHATSAPP']);
      const nilai = brand === 'UNI_SMILES' ? pick([2500000, 3500000, 4500000]) : pick([150000, 185000, 249000, 320000, 450000, 675000, 899000]);
      return { kanal, brand, hari, nilai, produk: brand === 'UNI_SMILES' ? pick(PRODUK_SMILES) : pick(PRODUK_GIFT) };
    };
    if (pola === 'rina') trx = [
      { kanal: 'WHATSAPP', brand: 'UNI_GIFT_STUDIO', hari: 230, nilai: 450000, produk: 'Gift Box Wisuda' },
      { kanal: 'WHATSAPP', brand: 'UNI_GIFT_STUDIO', hari: 52, nilai: 249000, produk: 'Custom Mug Couple' },
      { kanal: 'WHATSAPP', brand: 'UNI_GIFT_STUDIO', hari: 12, nilai: 185000, produk: 'Bucket Snack Mini' },
    ];
    else if (pola === 'loyal') { const n = 3 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) trx.push(buat(Math.max(2, Math.floor(rnd() * (hariDaftar - 5)) * (k === n - 1 ? 0.1 : 1)) | 0 || 3)); }
    else if (pola === 'reguler') { trx.push(buat(hariDaftar - 10)); trx.push(buat(5 + Math.floor(rnd() * 50))); }
    else if (pola === 'berisiko') { trx.push(buat(hariDaftar - 5)); trx.push(buat(65 + Math.floor(rnd() * 50))); }
    else if (pola === 'tidak') { trx.push(buat(hariDaftar - 5)); trx.push(buat(125 + Math.floor(rnd() * 60))); }
    else if (pola === 'baru') trx.push(buat(Math.max(1, hariDaftar - 2)));
    const wa = i === 0 ? '6281234567890' : `628${(1100000000 + i * 7919123) % 9000000000 + 1000000000}`.slice(0, 13);
    profil.push({ nama, username: i === 0 ? 'rina' : `${a}${b ? '.' + b : ''}`, email: i === 0 ? 'rina.kartika@gmail.com' : `${a}.${b || 'uni'}@example.com`, wa: pola === 'prospek' && i % 2 ? null : wa, hariDaftar, trx, pola, mpUser: `${a}${b || ''}${i}` });
  }

  const passwordCustomer = await pw('rina12345');
  const customers = [];
  for (const p of profil) {
    const c = await prisma.customer.create({ data: {
      username: p.username, nama: p.nama, email: p.email, noWhatsapp: p.wa, passwordHash: passwordCustomer, profilLengkap: Boolean(p.wa),
      kodeReferral: randomCode(6), tokenBerhentiLangganan: randomToken(16), persetujuanDataPada: hariLalu(p.hariDaftar), versiPersetujuan: 'v1.1', tanggalDaftar: hariLalu(p.hariDaftar, 9),
    } });
    await withTx((tx) => ubahPoin(tx, c.id, 50, 'SELAMAT_DATANG', null, 'Poin selamat datang'));
    await prisma.riwayatPoin.updateMany({ where: { customerId: c.id, sumber: 'SELAMAT_DATANG' }, data: { dibuatPada: c.tanggalDaftar } });
    const list = [];
    for (const t of p.trx) {
      const tanggal = hariLalu(Math.max(0, t.hari), 11 + Math.floor(rnd() * 8));
      const nomor = t.kanal === 'SHOPEE' ? `24${randomCode(4)}${Math.floor(rnd() * 1e6)}`.toUpperCase() : t.kanal === 'TIKTOK_SHOP' ? `57${Math.floor(1e15 + rnd() * 8e15)}` : `WA-${tanggal.toISOString().slice(2, 10).replace(/-/g, '')}-${randomCode(4)}`;
      list.push(await prisma.transaksi.create({ data: { kanal: t.kanal, brand: t.brand, nomorPesanan: nomor, noWhatsapp: t.kanal === 'WHATSAPP' ? p.wa : null, usernameMarketplace: t.kanal === 'WHATSAPP' ? null : p.mpUser, produk: t.produk, nilai: t.nilai, tanggal } }));
    }
    if (list.length && p.wa) await withTx((tx) => hubungkanTransaksi(tx, c.id, list));
    else if (list.length) { await prisma.transaksi.updateMany({ where: { id: { in: list.map((x) => x.id) } }, data: { noWhatsapp: null } }); }
    customers.push({ ...c, p });
  }
  // Riwayat poin transaksi mengikuti tanggal transaksinya.
  await prisma.$executeRawUnsafe(`UPDATE riwayat_poin r SET dibuat_pada = t.tanggal FROM transaksi t WHERE r.sumber = 'TRANSAKSI' AND r.referensi_id = t.id`);
  const rina = customers[0];
  // Referral: Budi direferensikan Rina.
  await prisma.customer.update({ where: { id: customers[1].id }, data: { direferensikanOlehId: rina.id, referralDiberikan: true } });
  await withTx(async (tx) => { await ubahPoin(tx, rina.id, 50, 'REFERRAL', customers[1].id, `Teman bergabung: ${customers[1].nama}`); await ubahPoin(tx, customers[1].id, 50, 'REFERRAL', rina.id, 'Bonus kode referral'); });

  console.log('• transaksi belum terhubung');
  // Pesanan Shopee milik Rina yang belum diklaim (untuk demo Klaim pesanan).
  await prisma.transaksi.create({ data: { kanal: 'SHOPEE', brand: 'UNI_GIFT_STUDIO', nomorPesanan: '2412019KX7T3', usernameMarketplace: 'rinakartika', produk: 'Hampers Lebaran Classic', nilai: 385000, tanggal: hariLalu(9, 14) } });
  await prisma.transaksi.create({ data: { kanal: 'SHOPEE', brand: 'UNI_GIFT_STUDIO', nomorPesanan: '2411287PQ2M8', usernameMarketplace: 'rinakartika', produk: 'Tumbler Grafir Nama', nilai: 129000, tanggal: hariLalu(40, 16) } });
  for (let k = 0; k < 8; k++) {
    const kanal = pick(['SHOPEE', 'TIKTOK_SHOP']);
    await prisma.transaksi.create({ data: { kanal, brand: 'UNI_GIFT_STUDIO', nomorPesanan: kanal === 'SHOPEE' ? `24${randomCode(10)}` : `57${Math.floor(1e15 + rnd() * 8e15)}`, usernameMarketplace: `pembeli${k + 1}`, produk: pick(PRODUK_GIFT), nilai: pick([150000, 249000, 320000]), tanggal: hariLalu(1 + Math.floor(rnd() * 40)) } });
  }
  for (let k = 0; k < 3; k++) await prisma.transaksi.create({ data: { kanal: 'WHATSAPP', brand: pick(['UNI_SMILES', 'UNI_GIFT_STUDIO']), nomorPesanan: `WA-${randomCode(8)}`, noWhatsapp: `62819${String(5550000 + k * 137).padStart(7, '0')}`, produk: pick(PRODUK_GIFT), nilai: 249000, tanggal: hariLalu(3 + k * 6) } });

  console.log('• klaim');
  await prisma.klaimPesanan.create({ data: { customerId: customers[3].id, kanal: 'TIKTOK_SHOP', nomorPesanan: '576120044718823', status: 'MENUNGGU', dibuatPada: hariLalu(4) } });

  console.log('• penukaran');
  const voucher = await prisma.benefit.findFirst({ where: { poinDibutuhkan: 120 } });
  await withTx(async (tx) => {
    const p = await tx.penukaran.create({ data: { customerId: rina.id, benefitId: voucher.id, poin: 120, kode: 'UNI-7K3P9Q', berlakuSampai: addDays(hariLalu(20), 90), dibuatPada: hariLalu(20) } });
    await ubahPoin(tx, rina.id, -120, 'PENUKARAN', p.id, `Tukar ${voucher.nama}`);
  });
  const loyalGold = customers.find((c) => c.p.pola === 'loyal');
  const ongkir = await prisma.benefit.findFirst({ where: { poinDibutuhkan: 150 } });
  await prisma.penukaran.create({ data: { customerId: loyalGold.id, benefitId: ongkir.id, poin: 150, kode: 'UNI-M4R2XT', status: 'DIPAKAI', dipakaiPada: hariLalu(6), diverifikasiOlehId: dewi.id, berlakuSampai: addDays(hariLalu(30), 90), dibuatPada: hariLalu(30) } });

  console.log('• segmen & tier');
  await jobHarian();

  console.log('• tiket');
  const T = [
    { c: rina, kanal: 'WEBSITE', brand: 'UNI_GIFT_STUDIO', kategori: 'PRODUK_RUSAK', judul: 'Mug pecah saat diterima', keluhan: 'Halo, mug custom pesanan saya datang dalam keadaan pecah di bagian gagang.', jamLalu: 3, status: 'DIPROSES', cs: dewi, nomorPesanan: null },
    { c: customers[2], kanal: 'WHATSAPP', brand: 'UNI_SMILES', kategori: 'PHOTOBOOTH', judul: 'Jadwal photobooth bentrok', keluhan: 'Acara wisuda saya lusa tapi admin konfirmasi jadwal crew belum ada.', jamLalu: 21, status: 'DIPROSES', cs: raka, mendesak: true },
    { c: customers[4], kanal: 'SHOPEE', brand: 'UNI_GIFT_STUDIO', kategori: 'PEMBAYARAN', judul: 'Refund belum masuk', keluhan: 'Sudah 6 hari refund dari Shopee belum masuk ke saldo saya.', jamLalu: 18, status: 'BARU' },
    { c: null, nama: 'Agus Salim', kontak: 'agus.salim@example.com', kanal: 'WEBSITE', brand: 'UNI_GIFT_STUDIO', kategori: 'PESANAN', judul: 'Pesanan belum dikirim', keluhan: 'Pesanan hampers saya sudah 4 hari belum ada resi.', jamLalu: 7, status: 'BARU' },
    { c: customers[7], kanal: 'TIKTOK_SHOP', brand: 'UNI_GIFT_STUDIO', kategori: 'PESANAN', judul: 'Salah warna pita', keluhan: 'Pita hampers warnanya merah, saya pesan biru navy.', jamLalu: 2, status: 'BARU' },
    { c: customers[9], kanal: 'WEBSITE', brand: 'UNI_GIFT_STUDIO', kategori: 'POIN_AKUN', judul: 'Poin transaksi WA belum masuk', keluhan: 'Transaksi WA minggu lalu belum menambah poin saya.', jamLalu: 10, status: 'DIPROSES', cs: dewi },
    { c: null, nama: 'Melati', kontak: '6285712340987', kanal: 'WHATSAPP', brand: 'UNI_SMILES', kategori: 'LAINNYA', judul: 'Tanya invoice untuk kantor', keluhan: 'Minta invoice resmi dengan NPWP kantor.', jamLalu: 1, status: 'BARU' },
    { c: customers[11], kanal: 'WEBSITE', brand: 'UNI_SMILES', kategori: 'PHOTOBOOTH', judul: 'Softcopy foto belum dikirim', keluhan: 'Acara sudah 3 hari lalu tapi link foto belum dikirim.', jamLalu: 28, status: 'SELESAI', cs: raka, solusi: 'Link Google Drive dikirim ulang ke email dan WhatsApp customer.', skor: 5 },
    { c: rina, kanal: 'WEBSITE', brand: 'UNI_GIFT_STUDIO', kategori: 'PRODUK_RUSAK', judul: 'Kartu ucapan salah nama', keluhan: 'Nama di kartu ucapan gift box wisuda salah ketik.', jamLalu: 24 * 220, status: 'SELESAI', cs: dewi, solusi: 'Kartu ucapan baru dengan nama yang benar dikirim gratis.', skor: 5 },
    { c: customers[13], kanal: 'SHOPEE', brand: 'UNI_GIFT_STUDIO', kategori: 'PRODUK_RUSAK', judul: 'Toples snack retak', keluhan: 'Toples snack retak waktu diterima.', jamLalu: 24 * 5, status: 'SELESAI', cs: dewi, solusi: 'Produk pengganti dikirim ulang gratis.', skor: 4, telat: true },
    { c: customers[16], kanal: 'WHATSAPP', brand: 'UNI_GIFT_STUDIO', kategori: 'PESANAN', judul: 'Ganti alamat kirim', keluhan: 'Mau ganti alamat pengiriman hampers.', jamLalu: 24 * 9, status: 'SELESAI', cs: raka, solusi: 'Alamat diperbarui sebelum paket diserahkan ke kurir.', skor: 5 },
    { c: customers[18], kanal: 'WEBSITE', brand: 'UNI_GIFT_STUDIO', kategori: 'PEMBAYARAN', judul: 'Transfer dobel', keluhan: 'Saya transfer dua kali untuk pesanan yang sama.', jamLalu: 24 * 12, status: 'SELESAI', cs: dewi, solusi: 'Kelebihan transfer dikembalikan penuh ke rekening customer.', skor: 4 },
    { c: customers[20], kanal: 'WEBSITE', brand: 'UNI_SMILES', kategori: 'PHOTOBOOTH', judul: 'Crew datang terlambat', keluhan: 'Crew photobooth datang 45 menit terlambat.', jamLalu: 24 * 16, status: 'SELESAI', cs: raka, solusi: 'Durasi diganti penuh dan potongan 10% dikembalikan.', skor: 3 },
    { c: customers[22], kanal: 'TIKTOK_SHOP', brand: 'UNI_GIFT_STUDIO', kategori: 'PRODUK_RUSAK', judul: 'Bunga kering rontok', keluhan: 'Bouquet bunga kering banyak yang rontok.', jamLalu: 24 * 21, status: 'SELESAI', cs: dewi, solusi: 'Refund 50% disetujui customer.' },
  ];
  for (const d of T) {
    const dibuat = new Date(NOW.getTime() - d.jamLalu * 3600e3);
    const t = await prisma.$transaction((tx) => buatTiket(tx, {
      customerId: d.c?.id ?? null, namaKontak: d.c?.nama ?? d.nama, kontak: d.c ? (d.kanal === 'WHATSAPP' ? d.c.noWhatsapp || d.c.email : d.c.email) : d.kontak,
      kanalAsal: d.kanal, brand: d.brand, nomorPesanan: d.nomorPesanan ?? null, judul: d.judul, kategori: d.kategori, mendesak: d.mendesak, keluhan: d.keluhan,
    }, d.kanal === 'WEBSITE' ? { tipe: 'SISTEM', nama: 'Uni Bot' } : { tipe: 'USER', id: dewi.id, nama: dewi.nama }));
    const batas = addHours(dibuat, 24);
    const upd = { dibuatPada: dibuat, batasWaktu: batas, status: d.status, ditanganiOlehId: d.cs?.id ?? null };
    if (d.status === 'SELESAI') {
      const tutup = new Date(dibuat.getTime() + (d.telat ? 27 : 4 + rnd() * 14) * 3600e3);
      Object.assign(upd, { solusi: d.solusi, ditutupPada: tutup, terlambat: tutup > batas, skorPenilaian: d.skor ?? null });
    }
    await prisma.tiket.update({ where: { id: t.id }, data: upd });
    await prisma.pesanTiket.updateMany({ where: { tiketId: t.id }, data: { dibuatPada: dibuat } });
    if (d.cs) await prisma.pesanTiket.create({ data: { tiketId: t.id, pengirimTipe: 'CS', pengirimId: d.cs.id, pengirimNama: d.cs.nama, isi: d.status === 'SELESAI' ? d.solusi : 'Halo, terima kasih sudah menghubungi kami. Kami sedang mengecek kendalanya ya.', dibuatPada: new Date(dibuat.getTime() + 40 * 60e3) } });
  }

  console.log('• lead & sesi chat');
  const leads = [['Yuni Astuti', '6281390001122', 'UNI_SMILES', 'Photobooth untuk wedding Februari'], ['PT Sinar Jaya', 'hrd@sinarjaya.example.com', 'UNI_GIFT_STUDIO', 'Hampers Lebaran 120 pcs untuk karyawan'], ['Doni', '6287811223344', 'UNI_SMILES', 'Paket photobooth ulang tahun anak'], ['Ratna', 'ratna@example.com', 'UNI_GIFT_STUDIO', 'Kado wisuda custom'], ['Kafe Senja', '6281288990011', 'UNI_SMILES', 'Photobooth grand opening']];
  for (const [i, [nama, kontak, brand, minat]] of leads.entries()) {
    const sesi = await prisma.sesiChat.create({ data: { tokenTamu: randomToken(12), brand, jenis: 'PERTANYAAN', hasil: 'TERJAWAB', dibuatPada: hariLalu(i * 3 + 1), ditutupPada: hariLalu(i * 3 + 1) } });
    await prisma.pesan.createMany({ data: [{ sesiChatId: sesi.id, pengirim: 'CUSTOMER', isi: minat, waktu: sesi.dibuatPada }, { sesiChatId: sesi.id, pengirim: 'AI', isi: 'Tentu! Tinggalkan nama dan kontakmu, tim kami akan menghubungi.', waktu: sesi.dibuatPada }] });
    await prisma.lead.create({ data: { nama, kontak, brand, minat, sesiChatId: sesi.id, status: ['BARU', 'BARU', 'DIHUBUNGI', 'DIHUBUNGI', 'BARU'][i], dibuatPada: sesi.dibuatPada } });
  }
  const hasilSesi = ['TERJAWAB', 'TERJAWAB', 'TERJAWAB', 'SELESAI_OLEH_AI', 'SELESAI_OLEH_AI', 'TIKET', 'DITINGGALKAN', 'TERJAWAB', 'SELESAI_OLEH_AI', 'TERJAWAB'];
  for (let k = 0; k < 24; k++) {
    const h = hasilSesi[k % hasilSesi.length];
    const s = await prisma.sesiChat.create({ data: { tokenTamu: randomToken(12), brand: pick(['UNI_SMILES', 'UNI_GIFT_STUDIO']), jenis: ['SELESAI_OLEH_AI', 'TIKET'].includes(h) ? 'KELUHAN' : 'PERTANYAAN', hasil: h, puas: h === 'SELESAI_OLEH_AI' ? true : h === 'TIKET' ? false : null, tahap: 'selesai', dibuatPada: hariLalu(Math.floor(rnd() * 28)), ditutupPada: NOW } });
    await prisma.pesan.create({ data: { sesiChatId: s.id, pengirim: 'AI', isi: 'Jawaban Uni Bot', umpanBalik: k % 4 === 0 ? 'SUKA' : k % 7 === 0 ? 'TIDAK_SUKA' : null, waktu: s.dibuatPada } });
  }

  console.log('• campaign');
  const kirim = hariLalu(6);
  const c1 = await prisma.campaign.create({ data: { nama: 'Poin Ekstra Akhir Tahun', segmenTarget: ['LOYAL', 'REGULER'], jenisPenawaran: 'POIN_EKSTRA', poinEkstra: 100, goldLebihDulu: true, status: 'TERKIRIM',
    materiJudul: 'Bonus 100 poin untuk belanja akhir tahun', materiIsi: 'Terima kasih sudah setia bersama Uni Inside Media. Klaim penawaran ini dan dapatkan tambahan 100 poin di transaksi berikutnya sampai akhir bulan.',
    disetujuiOlehId: admin.id, disetujuiPada: hariLalu(7), tanggalKirim: kirim, dibuatPada: hariLalu(8) } });
  const target1 = await prisma.customer.findMany({ where: { segmen: { in: ['LOYAL', 'REGULER'] } } });
  const ikutRina = target1.some((t) => t.id === rina.id) ? target1 : [...target1, await prisma.customer.findUnique({ where: { id: rina.id } })];
  for (const t of ikutRina) {
    const dk = t.tier === 'GOLD' ? kirim : addHours(kirim, 48);
    await prisma.penawaran.create({ data: { campaignId: c1.id, customerId: t.id, dikirimPada: dk, emailTerkirimPada: dk, berlakuSampai: addDays(dk, 30), status: rnd() < 0.35 && t.id !== rina.id ? 'DIKLAIM' : 'TERKIRIM', diklaimPada: null } });
  }
  await prisma.penawaran.updateMany({ where: { campaignId: c1.id, status: 'DIKLAIM' }, data: { diklaimPada: hariLalu(3) } });
  const c2 = await prisma.campaign.create({ data: { nama: 'Diskon Hampers Imlek', segmenTarget: ['LOYAL', 'BARU'], brandTarget: 'UNI_GIFT_STUDIO', jenisPenawaran: 'DISKON', kodeVoucher: 'IMLEK15', status: 'DRAFT',
    materiJudul: 'Diskon 15% hampers Imlek', materiIsi: 'Rayakan Imlek dengan hampers spesial. Klaim penawaran ini untuk mendapat kode voucher pribadi diskon 15% di Uni Gift Studio, lalu tunjukkan ke CS saat memesan.' } });
  const c3 = await prisma.campaign.create({ data: { nama: 'Kami Kangen Kamu', jenis: 'REAKTIVASI', segmenTarget: ['TIDAK_AKTIF'], jenisPenawaran: 'DISKON', kodeVoucher: 'BALIK20', status: 'DISETUJUI', disetujuiOlehId: admin.id, disetujuiPada: hariLalu(30),
    materiJudul: 'Kami kangen, ini diskon 20% untukmu', materiIsi: 'Sudah lama tidak mampir! Klaim penawaran ini untuk mendapat kode voucher pribadi diskon 20% di pesanan berikutnya, berlaku 30 hari.' } });
  const tdk = await prisma.customer.findMany({ where: { segmen: 'TIDAK_AKTIF' } });
  for (const t of tdk) { const dk = hariLalu(16); await prisma.penawaran.create({ data: { campaignId: c3.id, customerId: t.id, dikirimPada: dk, emailTerkirimPada: dk, berlakuSampai: addDays(dk, 30) } }); }
  // Campaign voucher yang sudah dikirim: tiap penerima yang mengklaim mendapat kode unik, sebagian sudah dipakai.
  const kirim4 = hariLalu(10);
  const c4 = await prisma.campaign.create({ data: { nama: 'Diskon Photobooth Wisuda', segmenTarget: ['LOYAL'], brandTarget: 'UNI_SMILES', jenisPenawaran: 'DISKON', kodeVoucher: 'WISUDA10', status: 'TERKIRIM',
    materiJudul: 'Diskon 10% photobooth wisuda', materiIsi: 'Musim wisuda tiba! Klaim penawaran ini untuk kode voucher pribadi diskon 10% sewa photobooth Uni-Smiles. Tunjukkan kodenya ke CS saat booking.',
    disetujuiOlehId: admin.id, disetujuiPada: hariLalu(11), tanggalKirim: kirim4, dibuatPada: hariLalu(12) } });
  const target4 = await prisma.customer.findMany({ where: { segmen: 'LOYAL' } });
  const ikut4 = target4.some((t) => t.id === rina.id) ? target4 : [...target4, await prisma.customer.findUnique({ where: { id: rina.id } })];
  for (const t of ikut4) {
    const r = rnd();
    const klaim = t.id === rina.id || r < 0.6;
    const pakai = t.id !== rina.id && r < 0.3;
    const trx = pakai ? await prisma.transaksi.findFirst({ where: { customerId: t.id, tanggal: { gte: kirim4 } }, orderBy: { tanggal: 'desc' } }) : null;
    await prisma.penawaran.create({ data: { campaignId: c4.id, customerId: t.id, dikirimPada: kirim4, emailTerkirimPada: kirim4, berlakuSampai: addDays(kirim4, 30),
      status: klaim ? 'DIKLAIM' : 'TERKIRIM', diklaimPada: klaim ? hariLalu(8) : null, kodeVoucher: klaim ? `WISUDA10-${randomCode(4)}` : null,
      dipakaiPada: pakai ? hariLalu(5) : null, dipakaiOlehId: pakai ? dewi.id : null, transaksiVoucherId: trx?.id ?? null } });
  }
  await prisma.campaign.create({ data: { nama: 'Ayo Coba Lagi', jenis: 'REAKTIVASI', segmenTarget: ['BERISIKO'], jenisPenawaran: 'POIN_EKSTRA', poinEkstra: 75, status: 'DRAFT',
    materiJudul: 'Poin ekstra menantimu', materiIsi: 'Klaim penawaran ini dan dapatkan 75 poin ekstra di transaksi berikutnya.' } });

  console.log('• notifikasi');
  await prisma.notifikasi.deleteMany({});
  const N = [
    [rina.id, 'tiket', 'Tiket TKT-0001 sedang diproses', 'Ditangani CS 1.', '/tiket/1', 2],
    [rina.id, 'penawaran', 'Bonus 100 poin untuk belanja akhir tahun', 'Klaim penawaran dan dapatkan tambahan 100 poin.', '/penawaran', 96],
    [rina.id, 'poin', 'Poin bertambah +231', '1 transaksi terhubung ke akunmu.', '/poin', 288],
    [rina.id, 'tier', 'Selamat, kamu naik ke Silver!', 'Pengali poinmu sekarang ×1,25.', '/poin', 3600],
  ];
  for (const [id, jenis, judul, isi, tautan, jam] of N) await prisma.notifikasi.create({ data: { penerimaTipe: 'CUSTOMER', penerimaId: id, jenis, judul, isi, tautan, dibuatPada: new Date(NOW - jam * 3600e3), dibacaPada: jam > 100 ? NOW : null } });
  const tiketBaru = await prisma.tiket.findMany({ where: { status: 'BARU' } });
  for (const t of tiketBaru) for (const u of [dewi, raka]) await prisma.notifikasi.create({ data: { penerimaTipe: 'USER', penerimaId: u.id, jenis: 'tiket', judul: `Tiket baru ${t.nomorTiket}`, isi: t.judul, tautan: `/cs/tiket/${t.id}`, dibuatPada: t.dibuatPada } });
  await prisma.notifikasi.create({ data: { penerimaTipe: 'USER', penerimaId: admin.id, jenis: 'akun', judul: 'Selamat datang di UNICeRM', isi: 'Data contoh sudah dimuat. Coba fitur impor transaksi dan campaign.', tautan: '/admin' } });
  await prisma.logAktivitas.deleteMany({});
  await prisma.logAktivitas.create({ data: { pelakuTipe: 'SISTEM', pelakuNama: 'Sistem', aksi: 'memuat data contoh', objek: 'Seed', detail: { customer: customers.length } } });

  // Eskalasi berdasarkan waktu sekarang (tiket yang sisa waktunya ≤ 4 jam).
  const { jobEskalasi } = await import('../src/jobs/index.js');
  const e = await jobEskalasi();
  const r = await prisma.customer.findUnique({ where: { id: rina.id } });
  console.log(`Selesai. ${customers.length} customer, ${T.length} tiket, eskalasi ${e.dieskalasi}. Rina: ${r.tier}, ${r.saldoPoin} poin, segmen ${r.segmen}.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
