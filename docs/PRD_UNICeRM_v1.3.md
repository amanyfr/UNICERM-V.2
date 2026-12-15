# PRD UNICeRM

**Versi 1.3** · 15 Des 2026 · Amany

UNICeRM adalah platform CRM berbasis AI yang menjadi pusat layanan pelanggan dan program loyalitas untuk dua brand Uni Inside Media: Uni-Smiles (photobooth) dan Uni Gift Studio (e-commerce).

> **Perubahan dari v1.2**: versi ini menyesuaikan PRD dengan aplikasi yang sudah dibangun. Uni Bot kini satu untuk kedua brand dan mengenali brand dari isi pesan. Voucher campaign memakai kode unik per customer yang diverifikasi CS dan dapat dihubungkan ke pesanan, sehingga hasil campaign terukur sampai voucher dipakai. Halaman Penawaran disederhanakan, logo baru (gelembung chat kuning berhuruf U) menggantikan Orb sebagai avatar Uni Bot, dan menu CS serta Admin memakai sidebar dua panel. Rinciannya ada di Lampiran C.
>
> **Perubahan dari v1.1** (v1.2): versi itu menyesuaikan PRD dengan prototipe UI. Customer kini masuk dengan email atau username dan password, atau dengan Google. Ada langkah Lengkapi Profil setelah mendaftar, preferensi notifikasi, umpan balik per jawaban Uni Bot, permintaan hapus akun dengan batas waktu, serta panduan antarmuka baru (navbar gelap, latar kuning-krem, Orb Uni Bot beranimasi). Rinciannya ada di Lampiran B.
>
> **Perubahan dari v1.0** (v1.1): versi itu menggabungkan hasil telaah sebelum pengembangan. Cron dipecah (eskalasi tiap 10 menit), chat tamu memakai Sesi Chat, tiket dan transaksi boleh belum memiliki akun, ada klaim tertunda, rumus poin diperjelas, penukaran benefit memakai kode yang diverifikasi CS, segmen didefinisikan lengkap, kategori dan prioritas tiket ditetapkan, pengaturan mencakup BR-01–BR-27, dan model data dilengkapi. Riwayatnya ada di Lampiran A.

Zona waktu seluruh sistem: **Asia/Jakarta (WIB)**. Semua batas waktu dihitung dalam jam kalender, bukan jam kerja.

---

## 1. Ringkasan Produk

UNICeRM menyelesaikan dua masalah pada Uni-Smiles dan Uni Gift Studio: keluhan customer yang lambat dan tidak tercatat, serta loyalitas customer yang rendah karena tidak ada data terpusat dan program retensi.

**Masalah**

1. Keluhan dan pertanyaan masuk dari tiga kanal (WhatsApp, chat Shopee, chat TikTok Shop), dibalas manual pada jam kerja, tidak tercatat, dan tidak memiliki batas waktu penyelesaian. Calon customer tidak ditindaklanjuti.
2. Transaksi direkap terpisah per kanal, customer yang sama tidak dikenali, tidak ada apresiasi untuk pembelian berulang, promo dibuat seragam, hasil promo hanya diperkirakan, dan customer yang tidak kembali dibiarkan.

**Tujuan**

1. Menyediakan layanan pelanggan terpusat dengan AI yang menjawab 24 jam di website dan menyelesaikan setiap keluhan maksimal 24 jam sejak tercatat.
2. Menyediakan data customer terpusat, program loyalitas, campaign berbasis AI, dan reaktivasi otomatis customer tidak aktif.

**Metrik keberhasilan**

| Metrik | Cara hitung | Target awal |
|---|---|---|
| Tiket selesai tepat waktu | Tiket dengan waktu tutup ≤ batas waktu ÷ tiket yang ditutup pada periode itu | ≥ 90% |
| Keluhan selesai oleh AI | Sesi chat keluhan yang dinyatakan puas oleh customer tanpa tiket ÷ seluruh sesi chat keluhan | ≥ 40% |
| Rata-rata waktu penyelesaian tiket | Rata-rata (waktu tutup − waktu tercatat) | < 24 jam |
| Calon customer tercatat | Jumlah lead baru dari website per bulan | Terukur sejak rilis |
| Repeat customer | Customer dengan ≥ 2 transaksi ÷ customer yang bertransaksi | Naik dibanding sebelum rilis |
| Tingkat reaktivasi | Customer tidak aktif yang bertransaksi dalam 30 hari sejak penawaran reaktivasi ÷ customer tidak aktif yang dikirimi penawaran (BR-25) | ≥ 10% |
| Klaim campaign | Penawaran diklaim ÷ penawaran terkirim | Terukur per campaign |
| Voucher campaign dipakai | Voucher yang diverifikasi CS ÷ penawaran diklaim, beserta total nilai pesanan yang memakai voucher | Terukur per campaign |

Target awal adalah usulan dan dapat disesuaikan setelah data baseline Uni-Smiles dan Uni Gift Studio dihitung.

---

## 2. Pengguna dan Peran

UNICeRM memiliki tiga peran pengguna: Customer (eksternal), CS dan Admin (internal). Pengunjung tanpa login (Publik) dapat memakai chat website. Proses otomatis dijalankan oleh Sistem.

| Peran | Deskripsi | Cara masuk |
|---|---|---|
| Publik | Pengunjung website brand yang belum login | Tanpa login, hanya halaman chat |
| Customer | Pelanggan atau calon pelanggan Uni-Smiles dan Uni Gift Studio | Email atau username dan password, atau akun Google |
| CS | Menangani pertanyaan dan keluhan customer | Email atau username dan password, akun dibuat Admin |
| Admin | Menangani eskalasi, data transaksi, campaign, dan pengaturan sistem | Email atau username dan password, akun dibuat Admin |

**Hak akses per menu**

| Menu | Customer | CS | Admin |
|---|---|---|---|
| Chat layanan pelanggan (Uni Bot) | Ya (juga Publik) | – | – |
| Riwayat tiket milik sendiri | Ya | – | – |
| Poin, tier, referral, penukaran poin, kode penukaran | Ya | – | – |
| Klaim pesanan marketplace | Ya | – | – |
| Penawaran saya | Ya | – | – |
| Notifikasi | Ya | Ya | Ya |
| Profil, preferensi notifikasi, privasi, dan permintaan hapus akun | Ya | – | – |
| Antrean dan penanganan tiket | – | Ya | Ya |
| Input tiket dari WhatsApp/marketplace | – | Ya | Ya |
| Verifikasi kode penukaran | – | Ya | Ya |
| Tiket eskalasi | – | – | Ya |
| Data customer dan calon customer | – | Lihat terbatas | Ya |
| Input transaksi WhatsApp dan impor pesanan marketplace | – | – | Ya |
| Benefit | – | – | Ya |
| Campaign dan template reaktivasi | – | – | Ya |
| Basis pengetahuan AI | – | – | Ya |
| Dashboard | – | Ringkasan tiket | Ya |
| Pengaturan aturan bisnis dan akun internal | – | – | Ya |
| Log aktivitas | – | – | Ya |

"Lihat terbatas" berarti CS melihat nama dan riwayat tiket customer, sedangkan email dan nomor telepon ditampilkan sebagian.

---

## 3. Ruang Lingkup

Versi ini mencakup layanan pelanggan dan loyalitas untuk Uni-Smiles (photobooth, kanal WhatsApp) dan Uni Gift Studio (e-commerce, kanal Shopee, TikTok Shop, dan WhatsApp), serta website kedua brand.

**Termasuk**

- Kontak CS UNICeRM pada website Uni-Smiles dan Uni Gift Studio (tombol "Hubungi CS" yang membuka halaman chat UNICeRM dengan penanda brand)
- Satu AI customer service (Uni Bot) untuk kedua brand, untuk pertanyaan dan keluhan di website, termasuk untuk pengunjung tanpa login
- Manajemen tiket dengan batas waktu 24 jam dan eskalasi
- Pencatatan calon customer (lead)
- Data customer terpusat lintas kanal
- Input transaksi WhatsApp dan impor file pesanan Shopee/TikTok Shop
- Klaim pesanan marketplace dengan nomor pesanan, termasuk klaim tertunda
- Poin, tier member (Bronze, Silver, Gold), referral, penukaran poin dengan kode penukaran
- Segmentasi customer harian
- Campaign dengan draft dari AI dan persetujuan Admin, dengan kode voucher unik per customer yang diverifikasi CS
- Reaktivasi otomatis customer tidak aktif dengan satu pengingat
- Notifikasi website dan email, dengan preferensi email per customer
- Pendaftaran dan login customer dengan email/username dan password atau akun Google
- Dashboard Admin dan log aktivitas

**Tidak termasuk**

- Lini bisnis Uni Inside lain (produk 3D printing, produksi multimedia)
- Integrasi WhatsApp Business API; pesan WhatsApp dicatat manual oleh CS
- Integrasi API Shopee dan TikTok Shop; data masuk melalui impor file
- Pembayaran atau checkout di dalam UNICeRM
- Aplikasi mobile native; customer mengakses UNICeRM melalui web responsif dari perangkat apa pun
- Input suara pada Uni Bot; ikon mikrofon di prototipe hanya penanda untuk pengembangan berikutnya
- Verifikasi email dengan tautan atau OTP saat mendaftar

---

## 4. Kebutuhan Fungsional

Kebutuhan dikelompokkan dalam tujuh modul. Prioritas P1 wajib ada untuk rilis dan sidang; P2 dikerjakan setelah seluruh P1 selesai.

### Modul A: Autentikasi dan Akun

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-A1 | Customer dapat mendaftar dengan nama lengkap, username, email, dan password, lalu login memakai email atau username dan password | Customer | P1 |
| FR-A1b | Customer dapat mendaftar dan login dengan akun Google; akun Google dengan email yang sama dengan akun yang sudah ada dihubungkan ke akun tersebut | Customer | P1 |
| FR-A2 | Customer menyetujui penggunaan data saat pertama mendaftar; waktu dan versi persetujuan disimpan | Customer | P1 |
| FR-A3 | CS dan Admin login dengan email atau username dan password | CS, Admin | P1 |
| FR-A4 | Admin dapat membuat, mengubah, dan menonaktifkan akun CS dan Admin | Admin | P1 |
| FR-A5 | Setelah mendaftar, customer diarahkan ke langkah Lengkapi Profil (nama, email, nomor WhatsApp, persetujuan email promo); langkah ini boleh dilewati ("Nanti saja") dan dapat dilengkapi kemudian di Profil. Nomor WhatsApp unik antarcustomer; username tidak dapat diubah | Customer | P1 |
| FR-A6 | Customer dapat mengisi kode referral saat mendaftar | Customer | P2 |
| FR-A7 | Customer dapat meminta penghapusan akun dari Profil; Admin memproses permintaan sesuai BR-30 (UU PDP) | Customer, Admin | P2 |
| FR-A8 | Customer dapat mengatur ulang password lewat tautan yang dikirim ke email ("Lupa password?") | Customer | P2 |
| FR-A9 | Customer dapat mengubah nama, email, dan nomor WhatsApp di Profil, serta keluar dari akun | Customer | P1 |

### Modul B: Layanan Pelanggan AI (Uni Bot)

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-B1 | Customer atau pengunjung dapat memulai chat dari website brand atau langsung dari halaman chat UNICeRM tanpa login; brand asal dari parameter website tercatat otomatis | Customer, Publik | P1 |
| FR-B1b | Satu Uni Bot melayani kedua brand. Sistem mengenali brand dari isi pesan (misalnya "photobooth" untuk Uni-Smiles, "hampers" untuk Uni Gift Studio); jika brand belum jelas, Uni Bot menanyakan brand yang dimaksud dengan pilihan tombol. Brand sesi dapat berganti saat topik berpindah | Sistem | P1 |
| FR-B2 | Sistem mengklasifikasikan pesan sebagai pertanyaan atau keluhan | Sistem | P1 |
| FR-B3 | Sistem menjawab pertanyaan berdasarkan basis pengetahuan brand yang terdeteksi | Sistem | P1 |
| FR-B4 | Sistem mencatat penanya yang menunjukkan minat dan belum menjadi customer sebagai calon customer (nama, kontak, minat) | Sistem | P1 |
| FR-B5 | Sistem meminta nomor pesanan untuk setiap keluhan | Sistem | P1 |
| FR-B6 | Sistem mencoba menyelesaikan keluhan dan menanyakan apakah customer puas | Sistem | P1 |
| FR-B7 | Jika customer tidak puas, Sistem membuat tiket secara otomatis; pengunjung tanpa login wajib mengisi nama dan kontak terlebih dahulu | Sistem | P1 |
| FR-B8 | Admin dapat mengelola basis pengetahuan AI per brand (FAQ, harga, kebijakan) | Admin | P1 |
| FR-B9 | Customer memberikan penilaian layanan (skor 1–5 dan komentar) setelah keluhan ditutup | Customer | P2 |
| FR-B10 | Sistem menyimpan sesi chat pengunjung dengan token tamu dan menghubungkannya ke akun saat pengunjung login | Sistem | P1 |
| FR-B11 | Halaman chat menampilkan pilihan topik cepat dari kedua brand (misalnya harga sewa photobooth, harga hampers, custom nama di mug, lama pengiriman, ada kendala dengan pesanan); untuk customer yang login, halaman menyapa dengan nama dan menampilkan status tiket aktif serta saldo poin | Customer, Publik | P1 |
| FR-B12 | Customer dapat memberi umpan balik suka/tidak suka pada setiap jawaban Uni Bot dan meminta jawaban ulang | Customer, Publik | P2 |
| FR-B13 | Saat tiket dibuat dari chat, Uni Bot menampilkan kartu tiket berisi nomor tiket, ringkasan keluhan, nomor pesanan, batas waktu, dan tahap penanganan, beserta tautan ke Tiket Saya | Sistem | P1 |

### Modul C: Manajemen Tiket

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-C1 | Sistem memberi tiket kategori, prioritas, dan batas waktu 24 jam sesuai BR-28 | Sistem | P1 |
| FR-C2 | CS dapat membuat tiket dari WhatsApp, chat Shopee, atau chat TikTok Shop beserta nama dan kontak, nomor pesanan, dan kanal asal | CS | P1 |
| FR-C3 | CS melihat antrean tiket dengan filter status, kanal, brand, dan prioritas; antrean diurutkan dari prioritas tertinggi lalu sisa waktu tersedikit | CS | P1 |
| FR-C4 | CS mengubah status tiket (baru, diproses, selesai) dan menulis solusi; saat tiket diproses, CS tercatat sebagai penangan | CS | P1 |
| FR-C5 | CS dapat mengeskalasi tiket ke Admin | CS | P1 |
| FR-C6 | Sistem mengeskalasi tiket otomatis saat sisa waktu ≤ 4 jam | Sistem | P1 |
| FR-C7 | Admin menangani dan menutup tiket eskalasi | Admin | P1 |
| FR-C8 | Customer melihat status dan riwayat tiket miliknya, dipisah menjadi tab Aktif dan Selesai, dengan tahap Dibuat, Diproses (beserta nama CS), dan Selesai serta batas waktu balasan | Customer | P1 |
| FR-C9 | Sistem mengirim notifikasi kepada customer saat tiket selesai | Sistem | P2 |
| FR-C10 | CS membalas customer melalui percakapan tiket untuk tiket dari website; customer dapat melihat dan membalasnya | CS, Customer | P1 |
| FR-C11 | Sistem mengirim notifikasi in-app kepada CS saat tiket baru masuk, dan kepada Admin saat ada tiket eskalasi | Sistem | P1 |
| FR-C12 | CS dapat mengubah kategori dan prioritas tiket | CS | P1 |
| FR-C13 | CS dan Admin dapat menambahkan catatan internal pada tiket yang tidak terlihat customer | CS, Admin | P2 |
| FR-C14 | Sistem menghubungkan tiket tanpa pemilik ke akun customer dengan email, nomor WhatsApp, atau username marketplace yang sama | Sistem | P1 |

### Modul D: Data Customer dan Transaksi

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-D1 | Admin mencatat transaksi WhatsApp beserta nomor WhatsApp customer dan brand | Admin | P1 |
| FR-D2 | Admin mengimpor file ekspor pesanan Shopee dan TikTok Shop (CSV/XLSX) | Admin | P1 |
| FR-D3 | Sistem mengelompokkan transaksi marketplace berdasarkan username | Sistem | P1 |
| FR-D4 | Customer mengklaim pesanan marketplace dengan nomor pesanan | Customer | P1 |
| FR-D5 | Sistem menghubungkan seluruh transaksi dengan username yang sama ke akun yang mengklaim | Sistem | P1 |
| FR-D6 | Setiap transaksi menyimpan kanal (Shopee, TikTok Shop, WhatsApp) dan brand (Uni-Smiles, Uni Gift Studio) | Sistem | P1 |
| FR-D7 | Admin melihat profil customer: riwayat transaksi, tiket, poin, tier, segmen | Admin | P1 |
| FR-D8 | Admin melihat pratinjau sebelum impor disimpan dan laporan hasil impor (berhasil, dilewati, gagal) | Admin | P1 |
| FR-D9 | Admin membatalkan transaksi (retur/refund) beserta pengurangan poin | Admin | P1 |
| FR-D10 | Sistem menyimpan klaim yang nomor pesanannya belum diimpor dan mencocokkannya pada impor berikutnya | Sistem | P1 |
| FR-D11 | Sistem menghubungkan transaksi WhatsApp ke customer dengan nomor WhatsApp yang sama | Sistem | P1 |

### Modul E: Loyalitas

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-E1 | Sistem menambahkan poin untuk setiap transaksi saat transaksi terhubung ke akun | Sistem | P1 |
| FR-E2 | Sistem menaikkan tier saat total poin terkumpul mencapai batas dan mengirim notifikasi | Sistem | P1 |
| FR-E3 | Customer melihat saldo poin, total poin terkumpul, tier, dan riwayat poin | Customer | P1 |
| FR-E4 | Customer menukarkan poin dengan benefit; Sistem memverifikasi saldo, tier, dan kuota | Customer, Sistem | P1 |
| FR-E5 | Setiap customer memiliki kode referral unik | Sistem | P2 |
| FR-E6 | Sistem memberi poin kepada customer baru dan pemilik kode pada transaksi pertama | Sistem | P2 |
| FR-E7 | Sistem membuat kode penukaran unik dengan masa berlaku untuk setiap penukaran | Sistem | P1 |
| FR-E8 | CS dan Admin memverifikasi kode penukaran dan menandainya sebagai dipakai | CS, Admin | P1 |
| FR-E9 | Admin mengelola katalog benefit (nama, brand, poin, khusus tier, kuota) | Admin | P1 |

### Modul F: Campaign dan Reaktivasi

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-F1 | Sistem memperbarui segmen dan status customer setiap hari | Sistem | P1 |
| FR-F2 | Admin membuat campaign dengan memilih segmen, brand (opsional), dan jenis penawaran (Diskon, Bonus/Upgrade, Poin Ekstra, Lintas Brand) | Admin | P1 |
| FR-F3 | Sistem menyusun draft materi campaign dengan AI | Sistem | P1 |
| FR-F4 | Admin mengedit dan menyetujui draft; tidak ada campaign terkirim tanpa persetujuan | Admin | P1 |
| FR-F5 | Admin menentukan awalan kode voucher pada campaign (misalnya WISUDA10). Sistem membuat kode unik untuk setiap penerima dengan format awalan-4 karakter acak (contoh `WISUDA10-K7PX`). Campaign Poin Ekstra tidak memakai kode | Admin, Sistem | P1 |
| FR-F6 | Sistem mengirim penawaran lewat email dan notifikasi website | Sistem | P1 |
| FR-F7 | Admin menyetujui template reaktivasi | Admin | P1 |
| FR-F8 | Sistem mengirim penawaran reaktivasi saat customer menjadi tidak aktif, dan satu pengingat setelah 14 hari jika belum diklaim | Sistem | P1 |
| FR-F9 | Customer melihat dan mengklaim penawaran di akunnya sesuai BR-29. Halaman Penawaran dibagi menjadi Siap dipakai (voucher dengan kode dan tombol Salin), Penawaran baru (tombol Klaim), dan Riwayat (dipakai atau kedaluwarsa) | Customer | P1 |
| FR-F10 | Setiap email promo memiliki tautan berhenti berlangganan | Sistem | P1 |
| FR-F11 | Admin dapat mengaktifkan opsi "Gold lebih dulu" pada campaign | Admin | P2 |
| FR-F12 | CS dan Admin memverifikasi kode voucher campaign di menu Verifikasi Kode, lalu menandainya dipakai. Nomor pesanan boleh diisi untuk menghubungkan voucher ke transaksi; Sistem menolak voucher yang sudah dipakai, kedaluwarsa, pesanan yang belum tercatat, pesanan milik customer lain, atau pesanan yang terjadi sebelum voucher diterima | CS, Admin | P1 |
| FR-F13 | Statistik campaign menampilkan terkirim, diklaim, dipakai, dan total nilai pesanan yang memakai voucher | Admin | P1 |

### Modul G: Dashboard dan Pengaturan

| ID | Kebutuhan | Peran | Prioritas |
|---|---|---|---|
| FR-G1 | Dashboard tiket: jumlah per status, tiket selesai ≤ 24 jam, rata-rata waktu penyelesaian, persentase selesai oleh AI | CS, Admin | P1 |
| FR-G2 | Dashboard customer: jumlah per segmen dan tier, repeat customer, calon customer | Admin | P1 |
| FR-G3 | Dashboard campaign: terkirim, diklaim, voucher dipakai, tingkat reaktivasi | Admin | P1 |
| FR-G4 | Filter dashboard per brand, kanal, dan periode | Admin | P2 |
| FR-G5 | Admin mengubah aturan bisnis BR-01–BR-27 dan BR-30 dengan validasi; setiap perubahan tercatat | Admin | P1 |
| FR-G6 | Admin melihat log aktivitas | Admin | P2 |
| FR-G7 | Customer dan staf melihat notifikasi in-app, menandainya sudah dibaca satu per satu atau sekaligus ("Tandai semua dibaca") | Semua | P1 |
| FR-G8 | Customer mengatur preferensi notifikasi: email tiket dan kode penukaran, serta email promo (BR-12). Notifikasi website selalu aktif | Customer | P2 |

---

## 5. Aturan Bisnis

Nilai pada BR-01–BR-27 dan BR-30 adalah nilai awal dan dapat diubah Admin melalui Pengaturan (FR-G5). Perubahan berlaku untuk perhitungan berikutnya tanpa mengubah poin yang sudah diberikan; tier dan segmen dihitung ulang pada job harian berikutnya. BR-28 dan BR-29 adalah aturan tetap.

### Akun

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-30 | Permintaan hapus akun | Diproses Admin paling lambat 14 hari kalender sejak diminta; customer diberi notifikasi saat selesai |
| BR-31 | Akun customer | Username 3–30 karakter (huruf kecil, angka, titik, garis bawah), unik dan tidak dapat diubah; email unik; password minimal 8 karakter |

BR-31 adalah aturan tetap.

### Tiket dan layanan

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-01 | Batas waktu penyelesaian tiket | 24 jam sejak tiket tercatat, untuk semua prioritas |
| BR-02 | Eskalasi otomatis | Saat sisa waktu tiket ≤ 4 jam |
| BR-27 | Batas Uni Bot | 500 karakter per pesan, 30 pesan per sesi, 20 pesan per 10 menit per token/IP, sesi ditutup setelah 30 menit tanpa pesan |

### Status aktivitas dan segmen

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-03 | Status aktif | Transaksi terakhir ≤ 60 hari |
| BR-04 | Status mulai pasif | Transaksi terakhir 61–120 hari |
| BR-05 | Status tidak aktif | Transaksi terakhir > 120 hari |
| BR-06 | Segmen baru | Akun ≤ 30 hari dengan tepat 1 transaksi |
| BR-07 | Segmen loyal | Status aktif dan ≥ 3 transaksi |
| BR-14 | Pembaruan segmen | Dijalankan otomatis setiap hari |

Customer yang belum memiliki transaksi berstatus **belum bertransaksi**. Setiap customer memiliki tepat satu segmen, diperiksa berurutan dan segmen pertama yang cocok dipakai:

| Urutan | Segmen | Syarat |
|---|---|---|
| 1 | Prospek | Belum bertransaksi |
| 2 | Tidak aktif | Status tidak aktif |
| 3 | Berisiko | Status mulai pasif |
| 4 | Baru | BR-06 |
| 5 | Loyal | BR-07 |
| 6 | Reguler | Status aktif selain di atas |

Jumlah transaksi dihitung lintas brand dan kanal, tidak termasuk transaksi yang dibatalkan.

### Transaksi dan klaim

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-13 | Klaim pesanan marketplace | Satu nomor pesanan dan satu username marketplace hanya dapat diklaim oleh satu akun |
| BR-19 | Impor file pesanan | CSV/XLSX, kolom dicocokkan dari nama header, pratinjau sebelum disimpan, hanya pesanan berstatus selesai, nomor pesanan ganda dilewati |
| BR-20 | Pembatalan transaksi | Poin transaksi dikurangi dari saldo dan total terkumpul; saldo tidak boleh negatif (menjadi 0 jika kurang) |
| BR-22 | Klaim tertunda | Menunggu impor hingga 30 hari, lalu gagal dan customer diberi notifikasi untuk menghubungi CS |

Nilai transaksi adalah total pembayaran untuk produk tanpa ongkos kirim. Brand transaksi Shopee dan TikTok Shop selalu Uni Gift Studio; brand transaksi WhatsApp dipilih Admin.

### Loyalitas

Tier ditentukan dari **total poin terkumpul** sepanjang waktu: semua poin yang diperoleh dari transaksi, selamat datang, referral, dan campaign. Penukaran poin tidak menurunkan tier. **Saldo poin** berkurang saat ditukar atau saat transaksi dibatalkan.

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-09 | Poin per transaksi | `floor(nilai transaksi × pengali tier ÷ 1.000)` |
| BR-10 | Batas tier | Bronze 0–499, Silver 500–1.499, Gold ≥ 1.500 total poin terkumpul |
| BR-15 | Pengali poin per tier | Bronze ×1, Silver ×1,25, Gold ×1,5 |
| BR-16 | Poin selamat datang | 50 poin saat akun dibuat, baik lewat email/username maupun Google; tidak menunggu Lengkapi Profil |
| BR-17 | Poin referral | 50 poin untuk customer baru dan 50 poin untuk pemilik kode, setelah transaksi pertama customer baru terhubung |
| BR-18 | Masa berlaku poin | Tidak kedaluwarsa |
| BR-21 | Masa berlaku kode penukaran | 90 hari; poin dikembalikan jika kode kedaluwarsa |
| BR-23 | Referral | Kode diisi saat mendaftar; tidak dapat memakai kode sendiri; poin diberikan sekali |

Contoh BR-09: transaksi Rp25.500 oleh customer Silver menghasilkan 25.500 × 1,25 ÷ 1.000 = 31,875, dibulatkan menjadi **31 poin**.

Poin diberikan saat transaksi terhubung ke akun. Jika beberapa transaksi terhubung sekaligus, transaksi diproses dari tanggal paling lama, dan tier dievaluasi ulang setelah setiap transaksi.

**Katalog benefit awal** (dikelola di menu Benefit, FR-E9)

| Benefit | Brand | Poin dibutuhkan | Catatan |
|---|---|---|---|
| Potongan Rp10.000 | Uni-Smiles dan Uni Gift Studio | 200 | |
| Potongan Rp25.000 | Uni-Smiles dan Uni Gift Studio | 450 | |
| Packaging premium | Uni Gift Studio | 250 | |
| Cetak foto tambahan | Uni-Smiles | 300 | |
| Tambahan durasi photobooth 30 menit | Uni-Smiles | 800 | |
| Upgrade gratis | Uni-Smiles dan Uni Gift Studio | 0 | Khusus Gold, 1 kali per tahun kalender |

Benefit Gold lainnya: akses lebih dulu ke campaign baru (BR-26).

**Alur pemakaian benefit**

1. Customer menukar poin. Sistem memeriksa saldo, tier, dan kuota, lalu langsung mengurangi saldo.
2. Sistem membuat kode penukaran unik (contoh `UNI-7KQ2MD`) yang berlaku sesuai BR-21.
3. Customer menunjukkan kode ke CS saat memesan lewat WhatsApp atau chat marketplace.
4. CS memeriksa kode di menu Verifikasi Kode, lalu menandainya dipakai.
5. Kode yang kedaluwarsa atau dibatalkan Admin mengembalikan poin ke saldo.

### Campaign dan reaktivasi

| Kode | Aturan | Nilai awal |
|---|---|---|
| BR-08 | Pengingat reaktivasi | Satu kali, 14 hari setelah penawaran dikirim, jika belum diklaim |
| BR-11 | Persetujuan campaign | Wajib disetujui Admin sebelum dikirim |
| BR-12 | Jangkauan campaign | Hanya customer yang memiliki akun dan tidak berhenti berlangganan promo |
| BR-24 | Masa berlaku penawaran | 30 hari sejak dikirim |
| BR-25 | Reaktivasi | Customer dianggap kembali aktif jika bertransaksi dalam 30 hari sejak penawaran reaktivasi dikirim. Penawaran reaktivasi dikirim sekali per periode tidak aktif. |
| BR-26 | Akses lebih dulu Gold | Customer Gold menerima penawaran saat campaign dikirim; tier lain 48 jam kemudian |

Email transaksional (tiket selesai, kode penukaran, klaim pesanan) tetap dikirim kepada customer yang berhenti berlangganan promo.

### Aturan tetap

**BR-28: Kategori dan prioritas tiket**

| Kategori | Prioritas awal |
|---|---|
| Produk rusak atau salah kirim | Tinggi |
| Pembayaran dan refund | Tinggi |
| Jadwal atau layanan photobooth | Tinggi |
| Pesanan dan pengiriman | Sedang |
| Lainnya | Sedang |
| Poin, akun, dan promo | Rendah |

AI mengusulkan kategori untuk tiket dari Uni Bot dan menaikkan prioritas satu tingkat jika mendeteksi urgensi (misalnya acara photobooth ≤ 48 jam lagi). CS memilih kategori untuk tiket yang dibuatnya. CS dapat mengubah kategori dan prioritas (FR-C12). Tiket tereskalasi tetap memiliki status baru/diproses/selesai dengan penanda Eskalasi dan hanya dapat ditutup Admin. Tiket yang lewat batas waktu ditandai terlambat. Tiket yang sudah selesai tidak dibuka kembali; customer memulai chat baru.

**BR-29: Klaim penawaran**

| Jenis penawaran | Saat diklaim |
|---|---|
| Diskon, Bonus/Upgrade, Lintas Brand | Kode voucher unik milik customer ditampilkan dan dapat disalin. Kode berlaku sekali pakai sampai masa berlaku penawaran (BR-24) dan dipakai dengan menunjukkannya ke CS saat memesan lewat WhatsApp atau chat marketplace |
| Poin Ekstra | Penawaran tercatat diklaim; poin ekstra masuk saat transaksi berikutnya terhubung dalam masa berlaku penawaran |

Poin Ekstra dikaitkan dengan transaksi agar penawaran mendorong pembelian, bukan sekadar menambah poin.

**Alur pemakaian voucher campaign**

1. Admin membuat campaign dengan awalan kode, menyetujui, lalu mengirimnya.
2. Saat penawaran ditampilkan atau diklaim, Sistem membuat kode unik untuk customer itu (contoh `HEMAT20-PZSE`). Klaim ulang menampilkan kode yang sama.
3. Customer menunjukkan kode ke CS saat memesan.
4. CS memeriksa kode di menu Verifikasi Kode, mengisi nomor pesanan bila ada, lalu menandainya dipakai. Pemakaian tercatat beserta CS yang memverifikasi.
5. Voucher yang dipakai masuk ke statistik campaign (dipakai dan nilai pesanan).

Kode unik mencegah satu kode promo disebar dan dipakai berkali-kali, dan memungkinkan hasil campaign diukur sampai pembelian.

---

## 6. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan |
|---|---|---|
| NFR-01 | Keamanan | Hak akses berdasarkan peran; setiap endpoint API memeriksa peran pengguna |
| NFR-02 | Keamanan | Password customer, CS, dan Admin disimpan dalam bentuk hash (bcrypt); setiap login dibatasi 5 percobaan gagal per 15 menit per akun dan IP; pesan galat tidak membedakan username yang tidak ada dan password yang salah |
| NFR-03 | Keamanan | Sesi memakai JWT di cookie `httpOnly`, `Secure`, `SameSite=Lax` dengan masa berlaku 7 hari untuk customer dan 8 jam untuk staf; seluruh koneksi melalui HTTPS. Login Google memakai Google Identity Services; ID token diverifikasi di backend terhadap `GOOGLE_CLIENT_ID` sebelum JWT diterbitkan, dan email akun staf tidak dapat dipakai untuk login Google customer. Token atur ulang password sekali pakai dan berlaku 60 menit. |
| NFR-04 | Privasi | Persetujuan penggunaan data saat mendaftar dan opsi berhenti berlangganan, mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| NFR-05 | Privasi | Customer hanya dapat melihat data miliknya sendiri |
| NFR-06 | Privasi | Screenshot laporan dan demo sidang memakai data dummy |
| NFR-07 | Kendali AI | AI hanya menjawab berdasarkan basis pengetahuan; keluhan yang tidak terselesaikan selalu dialihkan ke CS |
| NFR-08 | Kendali AI | Draft campaign dari AI tidak pernah terkirim tanpa persetujuan Admin |
| NFR-09 | Performa | Jawaban Uni Bot tampil ≤ 5 detik; jika API LLM gagal atau lewat batas, Uni Bot menampilkan pesan gangguan dan menawarkan pembuatan tiket. Halaman dashboard termuat ≤ 3 detik. |
| NFR-10 | Ketersediaan | Chat website dan Uni Bot dapat diakses 24 jam |
| NFR-11 | Kegunaan | Antarmuka web responsif untuk seluruh peran, sehingga Customer, CS, dan Admin dapat mengakses UNICeRM dari desktop, tablet, maupun ponsel melalui browser tanpa instalasi aplikasi; bahasa Indonesia |
| NFR-12 | Keterlacakan | Setiap perubahan status tiket, persetujuan campaign, perubahan pengaturan, pembatalan transaksi, verifikasi kode penukaran, dan pemakaian voucher campaign tercatat beserta pelaku, waktu, serta nilai sebelum dan sesudah |
| NFR-14 | Aksesibilitas | Animasi (halaman login/daftar dan logo Uni Bot) berhenti saat perangkat memakai pengaturan kurangi gerakan (`prefers-reduced-motion`); target sentuh minimal 44 px; kontras teks memenuhi WCAG AA |
| NFR-13 | Keandalan | Job terjadwal bersifat idempoten: menjalankan ulang tidak menghasilkan eskalasi, email, atau poin ganda |

---

## 7. Arsitektur, Teknologi, dan Integrasi

UNICeRM memakai arsitektur fullstack terpisah: frontend React + Vite dan backend Express.js dengan database PostgreSQL yang diakses melalui ORM Prisma.

| Komponen | Teknologi | Fungsi |
|---|---|---|
| Frontend | React + Vite | Portal customer berbasis web responsif (ponsel, tablet, desktop), halaman chat, dashboard CS dan Admin |
| Backend | Express.js (REST API) | Logika bisnis, autentikasi, hak akses |
| Database | PostgreSQL 16 (lokal untuk pengembangan; Railway atau layanan serupa untuk produksi) | Data customer, transaksi, tiket, poin, campaign |
| ORM | Prisma | Definisi skema di `schema.prisma`, migration database (`prisma migrate`), query yang aman tipe, transaksi database (`$transaction`) untuk operasi poin dan klaim, seed data dummy, dan Prisma Studio untuk melihat data. Query agregasi dashboard yang rumit dapat memakai SQL mentah (`$queryRaw`). |
| Penjadwal | Cron job di backend | Lihat tabel job di bawah |
| AI | API LLM (Google Gemini, dapat diganti lewat variabel lingkungan) | Deteksi brand dan klasifikasi pesan; jawaban Uni Bot dengan pendekatan RAG (mengambil basis pengetahuan per brand dan data customer yang login sebelum memanggil LLM); usulan kategori tiket; draft teks campaign |
| Login customer | Email/username + password (bcrypt, JWT) dan Google OAuth 2.0 (Google Identity Services, `google-auth-library`) | Pendaftaran dan login customer; Client ID diatur lewat variabel lingkungan `GOOGLE_CLIENT_ID` |
| Email | Layanan email transaksional (Resend, dapat diganti lewat variabel lingkungan) | Penawaran, pengingat, notifikasi, atur ulang password |
| Website brand | Tombol "Hubungi CS" | Membuka halaman chat UNICeRM dengan parameter brand, `?source=uni-smiles` atau `?source=uni-gift-studio` |

**Job terjadwal**

| Job | Jadwal | Tugas |
|---|---|---|
| Eskalasi tiket | Setiap 10 menit | Mengeskalasi tiket yang sisa waktunya ≤ 4 jam dan menandai tiket terlambat |
| Segmen harian | Setiap hari 00.30 WIB | Memperbarui status aktivitas, segmen, dan tier; menandai kode penukaran dan klaim tertunda yang kedaluwarsa |
| Reaktivasi harian | Setiap hari 09.00 WIB | Mengirim penawaran reaktivasi, pengingat hari ke-14, dan menandai penawaran kedaluwarsa |

Setiap job mencatat waktu mulai, waktu selesai, dan jumlah data yang diproses ke log aktivitas dengan pelaku Sistem.

**Alur data utama**

1. Website brand mengarahkan pengunjung ke halaman chat UNICeRM dengan penanda brand. Frontend membuat token tamu yang disimpan di browser.
2. Frontend mengirim pesan ke backend; backend mengenali brand dari isi pesan (atau menanyakannya), lalu memanggil API LLM bersama basis pengetahuan brand tersebut.
3. Keluhan yang tidak terselesaikan disimpan sebagai tiket di PostgreSQL dan muncul di antrean CS. Jika pengirimnya belum login, tiket menyimpan nama dan kontak dan terhubung ke akun saat kontak yang sama mendaftar.
4. Admin mengunggah file pesanan marketplace; backend membaca, memvalidasi, menampilkan pratinjau, menyimpannya sebagai transaksi, lalu mencocokkan klaim tertunda.
5. Job terjadwal mengeskalasi tiket, memperbarui segmen, dan mengirim penawaran reaktivasi melalui layanan email.
6. Customer mengklaim penawaran dan mendapat kode voucher unik; CS memverifikasi kode saat customer memesan, dan pemakaian dihitung pada statistik campaign.

---

## 8. Model Data

Model data berpusat pada entitas Customer dan Transaksi, dengan penanda kanal dan brand agar lini bisnis baru dapat ditambahkan tanpa mengubah struktur.

Model data diimplementasikan di `schema.prisma`. Nama model memakai bentuk PascalCase (misalnya `SesiChat`, `RiwayatPoin`), nama kolom di kode memakai camelCase dan dipetakan ke snake_case di database dengan `@map`. Status dan pilihan tetap (role, status tiket, kanal, brand, tier, segmen) memakai `enum`. Batasan keunikan seperti (kanal, nomor_pesanan), no_whatsapp, kode_referral, kode penukaran, dan kode voucher Penawaran ditegakkan di database dengan `@unique`/`@@unique`. Diagram ERD untuk dokumen dibuat langsung dari `schema.prisma`.

| Entitas | Atribut utama | Relasi |
|---|---|---|
| User | id, nama, username (unik), email, password_hash, role (CS, ADMIN), status (aktif, nonaktif), login_terakhir | Menangani Tiket; menyetujui Campaign; memverifikasi Penukaran dan voucher Penawaran |
| Customer | id, username (unik), password_hash (opsional), google_id (opsional, unik), metode_daftar (email, google), profil_lengkap, nama, email (unik), no_whatsapp (unik), tier, segmen, status_aktivitas, total_poin_terkumpul, saldo_poin, kode_referral (unik), direferensikan_oleh, persetujuan_data_pada, versi_persetujuan, berlangganan_email, email_transaksional, token_berhenti_langganan, hapus_akun_diminta_pada, hapus_akun_diproses_pada, tanggal_daftar, transaksi_terakhir_pada | Memiliki Transaksi, Tiket, Riwayat Poin, Penukaran, Penawaran |
| Lead | id, nama, kontak, brand, minat, sesi_chat_id, status (baru, dihubungi, menjadi_customer), customer_id, dibuat_pada | Berasal dari Sesi Chat; dapat berubah menjadi Customer |
| Sesi Chat | id, token_tamu, brand (opsional, diisi saat brand percakapan diketahui), customer_id (opsional), lead_id (opsional), jenis (pertanyaan, keluhan), hasil (terjawab, selesai_oleh_ai, tiket, ditinggalkan), puas, dibuat_pada, ditutup_pada | Memiliki Pesan Chat; dapat menghasilkan Lead atau Tiket |
| Pesan Chat | id, sesi_chat_id, pengirim (customer, ai), isi, umpan_balik (suka, tidak_suka, kosong), waktu | Milik Sesi Chat |
| Basis Pengetahuan | id, brand, kategori, pertanyaan, jawaban, aktif, diperbarui_pada | Dipakai Uni Bot |
| Transaksi | id, customer_id (opsional), kanal, brand, nomor_pesanan, username_marketplace, no_whatsapp, nilai, tanggal, status_klaim (belum_terhubung, terhubung), batch_impor_id, dibatalkan_pada. Unik: (kanal, nomor_pesanan) | Milik Customer setelah terhubung; menghasilkan Poin; dapat memakai voucher Penawaran |
| Klaim Pesanan | id, customer_id, kanal, nomor_pesanan, status (menunggu, berhasil, gagal), dibuat_pada, diproses_pada | Milik Customer |
| Batch Impor | id, kanal, nama_file, jumlah_baris, berhasil, dilewati, gagal, ringkasan_error, diimpor_oleh, waktu | Menghasilkan Transaksi |
| Tiket | id, nomor_tiket, customer_id (opsional), nama_kontak, kontak, sesi_chat_id, kanal_asal, brand, nomor_pesanan, kategori, prioritas, status (baru, diproses, selesai), tereskalasi, eskalasi_pada, alasan_eskalasi (manual, otomatis), terlambat, batas_waktu, ditangani_oleh, solusi, skor_penilaian, komentar_penilaian, dibuat_pada, ditutup_pada | Milik Customer; ditangani User; memiliki Pesan Tiket |
| Pesan Tiket | id, tiket_id, pengirim_tipe (customer, cs, admin, sistem), pengirim_id, isi, catatan_internal, dibuat_pada | Milik Tiket |
| Riwayat Poin | id, customer_id, sumber (transaksi, selamat_datang, referral, campaign, penukaran, pengembalian, pembatalan), referensi_id, jumlah (+/−), saldo_setelah, dibuat_pada | Milik Customer |
| Benefit | id, nama, deskripsi, brand (uni-smiles, uni-gift-studio, semua), poin_dibutuhkan, khusus_tier, kuota_per_customer, periode_kuota (tidak_ada, tahunan), status | Ditukar oleh Customer |
| Penukaran | id, customer_id, benefit_id, poin, kode (unik), status (aktif, dipakai, kedaluwarsa, dibatalkan), berlaku_sampai, dipakai_pada, diverifikasi_oleh | Milik Customer dan Benefit |
| Campaign | id, nama, jenis (campaign, reaktivasi), segmen_target, brand_target, jenis_penawaran, materi_judul, materi_isi, kode_voucher (awalan kode, kosong untuk Poin Ekstra), poin_ekstra, gold_lebih_dulu, status (draft, disetujui, terkirim), disetujui_oleh, disetujui_pada, tanggal_kirim | Menghasilkan Penawaran; template reaktivasi adalah Campaign jenis reaktivasi |
| Penawaran | id, campaign_id, customer_id, status (terkirim, diklaim, kedaluwarsa), kode_voucher (unik), dikirim_pada, diklaim_pada, dipakai_pada, dipakai_oleh_id, transaksi_voucher_id, pengingat_dikirim_pada, berlaku_sampai, transaksi_poin_ekstra_id | Milik Customer dan Campaign; diverifikasi User; dapat terhubung ke Transaksi yang memakai voucher |
| Notifikasi | id, penerima_tipe (customer, user), penerima_id, jenis, judul, isi, tautan, dibaca_pada, dibuat_pada | Milik Customer atau User |
| Pengaturan | kunci, nilai, tipe, keterangan, diperbarui_oleh, diperbarui_pada | Menyimpan aturan bisnis BR-01 s.d. BR-27 dan BR-30 |
| Token Atur Ulang Password | id, customer_id, token_hash, berlaku_sampai, dipakai_pada | Milik Customer (FR-A8) |
| Log Aktivitas | id, pelaku_tipe (user, customer, sistem), pelaku_id, aksi, objek, objek_id, detail (nilai sebelum dan sesudah), waktu | Memenuhi NFR-12 |

---

## 9. Asumsi, Batasan, Risiko, dan Pertanyaan Terbuka

**Asumsi**

- Seller Center Shopee dan TikTok Shop menyediakan file ekspor pesanan yang memuat nomor pesanan, username pembeli, produk, total, status, dan tanggal.
- Admin mengimpor data pesanan marketplace minimal sekali seminggu.
- Kartu member disertakan di setiap paket marketplace.

**Batasan**

- Uni Bot hanya melayani chat di website; WhatsApp dan chat marketplace ditangani CS.
- Campaign hanya menjangkau customer yang sudah memiliki akun.
- Data pembeli marketplace disamarkan oleh platform, sehingga identitas customer hanya lengkap setelah customer mengklaim pesanan.
- Nomor WhatsApp tidak diverifikasi dengan OTP; keunikan nomor antarcustomer menjadi pengaman awal.
- Email saat mendaftar tidak diverifikasi; email Google dianggap terverifikasi.

**Risiko dan mitigasi**

| Risiko | Mitigasi |
|---|---|
| AI memberi jawaban keliru | Jawaban dibatasi pada basis pengetahuan; customer tidak puas langsung menjadi tiket |
| Sedikit customer marketplace yang mengklaim pesanan | Insentif poin pertama pada kartu member; klaim tertunda agar klaim sebelum impor tidak ditolak |
| Kartu member dianggap mengarahkan transaksi ke luar marketplace | Isi kartu dibingkai sebagai klaim poin dan garansi, bukan ajakan belanja di luar platform |
| Email promo masuk spam atau dianggap mengganggu | Pengingat dibatasi satu kali; tautan berhenti berlangganan di setiap email |
| Biaya atau kuota API LLM | Memakai paket gratis atau berbiaya rendah dan menerapkan batas Uni Bot (BR-27) |
| Format file ekspor marketplace berubah | Validasi kolom saat impor, pratinjau, dan pesan kesalahan yang jelas |
| Password customer ditebak atau bocor | Batas percobaan login (NFR-02), password minimal 8 karakter, opsi login Google |
| Kode voucher campaign disebar dan dipakai berulang | Kode unik per customer, sekali pakai, diverifikasi CS, dan dapat dihubungkan ke nomor pesanan milik customer yang sama |
| Nomor WhatsApp orang lain dipakai untuk mengambil transaksi | Nomor unik antarcustomer; Admin dapat melepas hubungan transaksi dan tercatat di log |

**Pertanyaan terbuka** (tidak menghambat pengembangan; sementara memakai nilai di dokumen ini)

- Apakah nilai poin, tier, dan katalog benefit sudah sesuai dengan harga layanan Uni-Smiles dan Uni Gift Studio?
- Apakah poin perlu masa berlaku untuk mendorong penukaran?
- Apakah Google Gemini dan Resend dipakai untuk produksi?
- Apakah voucher campaign perlu juga dibuat sebagai voucher toko di Shopee/TikTok Shop, atau cukup diverifikasi CS lewat chat?
- Apakah email perlu diverifikasi saat mendaftar dengan email dan password?
- Apakah website Uni-Smiles dan Uni Gift Studio sudah tersedia untuk dipasangi tombol "Hubungi CS"? Untuk demo disediakan halaman contoh website brand.

---

## 10. Panduan Antarmuka

Antarmuka UNICeRM memakai warna dari logo Uni Inside (hitam dan kuning) dengan latar krem hangat. Panduan ini mengikuti prototipe UI pada kanvas desain "Prototype UI UNICeRM".

**Palet warna**

| Peran | Nama | Hex | Penggunaan |
|---|---|---|---|
| Utama | Charcoal | #161616 | Teks utama, menu pil customer, tombol utama, kartu penawaran |
| Aksen 1 | Uni Yellow | #F9D02C | Menu aktif di menu pil customer dan sidebar staf, logo dan avatar Uni Bot, tombol di atas latar gelap, badge penting; teks di atasnya selalu Charcoal |
| Aksen 2 | Craft Amber | #E2A44A | Gradasi latar, grafik, label tier |
| Aksen 3 | Ember Orange | #E2723A | Titik notifikasi baru, akhir gradasi progres poin |
| Latar | Cream | #F3F1EC → #F7E8C6 | Gradasi latar halaman dari atas ke bawah |
| Permukaan | White 82% | rgba(255,255,255,0.82) | Kartu dan panel di atas latar krem |
| Netral | Stone 500 | #8A8378 | Teks keterangan |
| Netral | Stone 400 | #A39A8C | Baris pembuka judul (misalnya "Halo, Rina") |
| Status | Success | #2E9E5B | Tiket selesai, klaim berhasil |
| Status | Warning | #E08A1E | Tiket mendekati batas 24 jam |
| Status | Danger | #D64545 | Tiket eskalasi, terlambat, error |
| Status | Info | #3B7DD8 | Tiket baru, diproses |

Aturan kontras: teks putih tidak dipakai di atas kuning atau amber; gunakan Charcoal agar terbaca. Warna status selalu disertai label teks, tidak hanya warna.

**Latar halaman**

- Customer dan chat Uni Bot: gradasi krem dengan cahaya kuning-amber kabur di bagian atas dan beberapa kilau bintang putih, memudar ke krem di bawah.
- Login, Daftar, dan Lengkapi Profil: foto bergaris pada panel kiri (web) atau atas (ponsel), panel form dengan latar kuning-krem, kilau bintang, dan kartu kaca.
- CS dan Admin: latar foto bergaris di bagian atas halaman yang memudar ke latar krem-kuning, dengan kartu putih di bawahnya; sidebar di kiri berlatar krem pekat.

**Tipografi**

- Font utama: Inter untuk seluruh isi aplikasi (SemiBold untuk judul, Regular/Medium untuk isi, minimal 14 px untuk teks isi; label kecil minimal 11 px). Angka di dashboard memakai angka tabular.
- Judul halaman customer memakai dua tingkat: baris pembuka abu-abu (Stone 400) lalu judul tebal Charcoal, misalnya "Halo, Rina" / "Senang kamu kembali."
- Font aksen: EB Garamond hanya untuk logo kata "UNICeRM" dan judul besar di panel foto login. Tidak dipakai di tabel, form, atau teks kecil.

**Navigasi**

- Customer (web): header berisi logo di kiri; navbar pil berwarna Charcoal di tengah (Beranda, Uni Bot, Poin, Klaim) dengan menu aktif berlatar Uni Yellow; ikon notifikasi dan avatar di kanan.
- Customer (ponsel): navbar pil Charcoal yang melayang di bagian bawah dengan empat menu yang sama; header berisi ikon notifikasi atau tombol kembali, judul halaman, dan avatar yang membuka Profil.
- CS dan Admin: sidebar dua panel di kiri.
  - Rel ikon (sempit): logo, tombol grup menu, notifikasi, dan avatar.
  - Panel menu: judul grup, daftar menu dalam grup, blok pengguna dengan menu ⋮ (Keluar), dan tombol ciutkan. Panel dapat diciutkan sehingga hanya rel ikon yang tampil; pilihan ini diingat browser.
  - Grup menu Admin: Utama (Ringkasan, Tiket, Customer, Calon Customer), Pemasaran (Campaign, Template Reaktivasi, Benefit, Verifikasi Kode), Data (Transaksi & Impor, Basis Pengetahuan), Sistem (Akun Internal, Pengaturan, Log Aktivitas).
  - Grup menu CS: Layanan (Antrean, Catat Tiket, Dashboard), Customer (Customer, Verifikasi Kode, Transaksi WA).
  - Ponsel dan tablet (lebar < 960 px): sidebar tersembunyi dan dibuka sebagai laci dari tombol menu di bilah atas.

**Komponen**

- Kartu putih transparan dengan sudut 18–24 px dan bayangan hangat tipis; kartu penawaran utama berlatar Charcoal.
- Tombol utama berbentuk pil berwarna Charcoal; tombol di atas latar gelap berwarna Uni Yellow. Target sentuh minimal 44 px.
- Kartu voucher di Penawaran berbentuk tiket dengan kode besar dan tombol Salin; penawaran yang belum diklaim tampil sebagai kartu dengan tombol Klaim; riwayat tampil sebagai baris ringkas.
- Pilihan (select) di atas latar foto memakai gaya kaca dengan panah putih tunggal.
- Kartu tiket di chat berbentuk sobekan tiket: bagian atas Charcoal berisi nomor tiket, bagian bawah krem berisi rincian, progres tiga tahap, dan tombol "Pantau di Tiket saya". Email customer ditampilkan tersamar (misalnya r***a@gmail.com).

**Logo dan avatar Uni Bot**

Logo UNICeRM berupa gelembung chat kuning (Uni Yellow) dengan huruf "U" hitam dan satu kilau bintang. Logo yang sama dipakai di header, sidebar staf, favicon, dan sebagai avatar Uni Bot di chat, sapaan Beranda, dan kartu poin. Logo kata "UNICeRM" memakai EB Garamond di sebelah logo.

Avatar Uni Bot berukuran besar melayang pelan dengan cahaya lembut di sekelilingnya, dan kilau bintang berkedip. Saat Uni Bot sedang menyusun jawaban, kilau berkedip lebih cepat sebagai penanda "berpikir". Avatar kecil di gelembung chat statis kecuali kilaunya.

**Animasi**

Animasi masuk dan efek hover hanya dipakai di halaman Login, Daftar, dan Lengkapi Profil. Halaman lain statis, kecuali logo Uni Bot. Semua animasi berhenti jika perangkat memakai pengaturan kurangi gerakan (NFR-14).

**Daftar halaman**

Setiap halaman Customer tersedia dalam tata letak ponsel dan web.

| Peran | Halaman |
|---|---|
| Publik | Halaman chat dari website brand (tanpa login) |
| Customer | Masuk & Daftar (email/username dan password, atau Google), Lengkapi Profil, Beranda (sapaan, kartu poin dan tier, langkah awal untuk customer baru, penawaran utama, tiket dan klaim, pintasan), Chat Uni Bot, Tiket Saya (tab Aktif/Selesai, percakapan, penilaian), Poin & Benefit (termasuk Kode Penukaran Saya), Klaim Pesanan, Penawaran (Siap dipakai, Penawaran baru, Riwayat), Notifikasi, Profil (data diri, kode referral, privasi, hapus akun, keluar) |
| CS | Masuk, Antrean Tiket, Detail Tiket, Catat Tiket Baru, Verifikasi Kode (kode penukaran dan voucher campaign), Data Customer (terbatas), Transaksi WhatsApp, Dashboard Tiket, Notifikasi |
| Admin | Ringkasan, Tiket Eskalasi, Data Customer, Calon Customer, Transaksi & Impor Pesanan (25 baris per halaman), Basis Pengetahuan, Benefit, Campaign, Template Reaktivasi, Verifikasi Kode, Akun Internal, Pengaturan Aturan Bisnis, Log Aktivitas, Notifikasi |

---

## Lampiran A. Riwayat Perubahan v1.0 → v1.1

| No | Bagian | Perubahan |
|---|---|---|
| 1 | 7 | Cron dipecah menjadi tiga job; eskalasi tiket dijalankan tiap 10 menit agar jendela ≤ 4 jam tidak terlewat |
| 2 | 4, 8 | Chat tanpa login didukung oleh entitas Sesi Chat dan token tamu (FR-B10); pengunjung yang mengeluh wajib mengisi kontak |
| 3 | 4, 8 | Tiket boleh tanpa akun dan otomatis terhubung saat kontak cocok (FR-C14) |
| 4 | 4, 5, 8 | Transaksi boleh tanpa akun; poin diberikan saat terhubung; klaim tertunda (FR-D10, BR-22); transaksi WhatsApp terhubung lewat nomor WhatsApp (FR-D11) |
| 5 | 5 | Rumus poin `floor(nilai × pengali ÷ 1.000)`; saldo poin dipisah dari total poin terkumpul |
| 6 | 4, 5, 8 | Penukaran memakai kode penukaran yang diverifikasi CS (FR-E7, FR-E8); entitas Penukaran, Pesan Tiket, Notifikasi, Klaim Pesanan, Batch Impor ditambahkan |
| 7 | 5 | Status aktivitas dan enam segmen didefinisikan dengan urutan prioritas |
| 8 | 5 | Kategori dan prioritas tiket ditetapkan (BR-28) |
| 9 | 4, 5 | Pengaturan mencakup BR-01–BR-27; katalog benefit dikelola di menu Benefit (FR-E9) |
| 10 | 5 | Aturan baru BR-19–BR-29: impor, pembatalan, kode penukaran, klaim tertunda, referral, masa berlaku penawaran, reaktivasi, akses Gold, batas Uni Bot, kategori tiket, klaim penawaran |
| 11 | 5 | Poin Ekstra masuk saat transaksi berikutnya, bukan saat penawaran diklaim |
| 12 | 1 | Definisi metrik diperjelas |
| 13 | 6 | NFR-02, NFR-03, NFR-09, NFR-12 dirinci; NFR-13 ditambahkan |
| 14 | 2, 10 | Hak akses dan daftar halaman menyesuaikan menu baru |
| 15 | 7, 8 | Prisma ditetapkan sebagai ORM; konvensi implementasi model data di `schema.prisma` ditambahkan |

---

## Lampiran B. Riwayat Perubahan v1.1 → v1.2

| No | Bagian | Perubahan |
|---|---|---|
| 1 | 2, 4 | Customer mendaftar dan login dengan email atau username dan password (FR-A1), atau Google (FR-A1b). CS dan Admin dapat login dengan email atau username (FR-A3) |
| 2 | 4 | Langkah Lengkapi Profil setelah mendaftar, boleh dilewati (FR-A5); atur ulang password (FR-A8); ubah data diri dan keluar di Profil (FR-A9) |
| 3 | 4 | Topik cepat dan sapaan personal di chat (FR-B11), umpan balik per jawaban (FR-B12), kartu tiket di chat (FR-B13) |
| 4 | 4 | Tiket Saya memakai tab Aktif/Selesai dan tahap penanganan (FR-C8); "Tandai semua dibaca" (FR-G7); preferensi notifikasi email (FR-G8) |
| 5 | 5 | BR-30 batas proses hapus akun 14 hari; BR-31 aturan username, email, dan password; BR-16 diperjelas (poin selamat datang saat akun dibuat) |
| 6 | 6 | NFR-02 berlaku untuk login customer; NFR-03 menambah token atur ulang password; NFR-14 aksesibilitas dan animasi |
| 7 | 7, 8 | Login email/username ditambahkan di arsitektur; atribut akun pada User dan Customer, umpan balik pada Pesan Chat, entitas Token Atur Ulang Password |
| 8 | 3, 9 | Input suara dan verifikasi email dicatat di luar lingkup; risiko password dan pertanyaan verifikasi email ditambahkan |
| 9 | 10 | Panduan antarmuka diperbarui: palet, latar, font Inter, navbar gelap dengan menu aktif kuning, komponen, Orb Uni Bot beranimasi, kebijakan animasi, dan daftar halaman |

---

## Lampiran C. Riwayat Perubahan v1.2 → v1.3

| No | Bagian | Perubahan |
|---|---|---|
| 1 | 3, 4, 7 | Satu Uni Bot untuk kedua brand dengan deteksi brand otomatis dan pertanyaan pilihan brand jika belum jelas (FR-B1b); topik cepat memuat kedua brand (FR-B11) |
| 2 | 4, 5 | Voucher campaign memakai kode unik per customer dari awalan yang ditentukan Admin (FR-F5); BR-29 dan alur pemakaian voucher diperbarui |
| 3 | 4 | Verifikasi voucher campaign oleh CS dengan nomor pesanan opsional dan validasi (FR-F12); statistik dipakai dan nilai pesanan (FR-F13, FR-G3) |
| 4 | 1 | Metrik baru: voucher campaign dipakai |
| 5 | 4, 10 | Halaman Penawaran disederhanakan: Siap dipakai, Penawaran baru, Riwayat (FR-F9) |
| 6 | 6, 7 | Login Google memakai Google Identity Services dan `GOOGLE_CLIENT_ID`; email staf diblokir untuk login Google (NFR-03); PostgreSQL 16 ditetapkan |
| 7 | 6 | NFR-12 mencakup pemakaian voucher campaign |
| 8 | 8 | Sesi Chat: brand opsional. Penawaran: kode_voucher unik, dipakai_pada, dipakai_oleh_id, transaksi_voucher_id. Campaign: kode_voucher menjadi awalan |
| 9 | 9 | Risiko penyebaran kode voucher dan pertanyaan voucher marketplace ditambahkan |
| 10 | 10 | Logo baru (gelembung chat kuning berhuruf U dan kilau) menggantikan Orb sebagai identitas dan avatar Uni Bot |
| 11 | 10 | Navigasi CS dan Admin memakai sidebar dua panel (rel ikon dan panel menu berkelompok, dapat diciutkan, laci di ponsel) |
| 12 | 10 | Beranda customer memuat langkah awal; Transaksi dipaginasi 25 baris; select kaca diperbaiki |
