# UNICeRM

CRM berbasis AI untuk dua brand Uni Inside Media: **Uni-Smiles** (photobooth) dan **Uni Gift Studio** (hampers dan kado custom). Aplikasi ini dibangun mengikuti `docs/PRD_UNICeRM_v1.2.md`.

Isi aplikasi:
- **Customer**: Uni Bot (chat 24 jam), tiket keluhan, poin dan tier, tukar benefit, klaim pesanan marketplace, penawaran, dan notifikasi.
- **CS**: antrean tiket, mencatat tiket dari WhatsApp atau marketplace, verifikasi kode penukaran poin dan voucher campaign (kode unik per customer, sekali pakai), data customer (kontak disamarkan), transaksi WhatsApp, dan dashboard tiket.
- **Admin**: semua menu CS, ditambah ringkasan, customer, lead, impor Shopee/TikTok, basis pengetahuan, benefit, campaign dan reaktivasi, akun internal, pengaturan aturan bisnis (BR), log aktivitas, dan proses terjadwal.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Server | Node.js 20+, Express 4 (ESM), Prisma 5, PostgreSQL 16 |
| Auth | JWT di cookie httpOnly `unicerm_sesi`, bcryptjs, Google Sign-In (opsional) |
| Proses terjadwal | node-cron, zona waktu Asia/Jakarta |
| AI | Gemini API. Tanpa API key, Uni Bot memakai jawaban berbasis aturan dari basis pengetahuan. |
| Email | Resend. Tanpa API key, email dicatat ke konsol dan ke `/api/dev/outbox`. |
| Client | React 18, Vite 5, React Router 6, CSS biasa (tanpa framework UI) |

## Menjalankan secara lokal

### 1. Siapkan database PostgreSQL

```sql
CREATE USER unicerm WITH PASSWORD 'unicerm' CREATEDB;
CREATE DATABASE unicerm OWNER unicerm;
```

### 2. Server

```bash
cd server
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Server berjalan di `http://localhost:4000`.

### 3. Client (mode pengembangan)

```bash
cd client
npm install
npm run dev
```

Buka `http://localhost:5173`. Vite meneruskan `/api` ke port 4000.

### Mode produksi (satu port)

Bangun client dulu, lalu jalankan server. Server akan menyajikan `client/dist` di port 4000.

```bash
cd client && npm run build
```

```bash
cd server && npm start
```

Untuk mematikan proses terjadwal saat demo, jalankan server dengan `DISABLE_CRON=1`.

### Tes

```bash
cd server && npm test
```

## Akun demo (dari seed)

| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `admin12345` |
| CS | `cs1` atau `cs2` | `cs123456` |
| Customer | `rina` | `rina12345` |

Semua customer hasil seed memakai password `rina12345`.

Data demo untuk Rina:
- Tier Silver, 972 poin, segmen Loyal.
- Tiket TKT-0001 sedang diproses.
- Kode penukaran aktif `UNI-7K3P9Q`.
- Nomor pesanan Shopee `2412019KX7T3` belum terhubung. Klaim nomor ini di menu Klaim untuk mencoba BR klaim marketplace.

## Variabel lingkungan opsional

| Kunci | Fungsi |
|---|---|
| `GEMINI_API_KEY` | Jawaban Uni Bot dan draf campaign memakai Gemini. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Mengirim email sungguhan. |
| `GOOGLE_CLIENT_ID` | Mengaktifkan tombol "Masuk dengan Google". |
| `APP_URL` | Origin yang diizinkan di produksi dan dipakai untuk tautan di email. |

## Contoh file impor

`docs/contoh/contoh-impor-shopee.xlsx` dan `docs/contoh/contoh-impor-tiktok.csv` dapat diunggah di **Admin → Transaksi & Impor**. Langkahnya: Pratinjau dulu, lalu Simpan.

Hanya pesanan berstatus selesai yang disimpan, dan nomor pesanan ganda dilewati.

## Struktur

```
server/
  prisma/            schema, migrasi, seed
  src/app.js         middleware, routing /api, sajian SPA
  src/routes/        auth, chat (Uni Bot), me (area customer), tiket, customers,
                     lead, transaksi (WA + impor), kode, benefit, kb (pengetahuan),
                     campaign, dashboard, pengaturan, akun, log, jobs, notifikasi
  src/services/      rules (BR), poin, linking, tiket, campaign
  src/jobs/          eskalasi (10 menit), harian (00.30 WIB), reaktivasi (09.00 WIB)
  src/lib/           auth, llm, email, notify, settings, log, time, util
  test/              unit test aturan bisnis
client/
  src/pages/         auth, Chat, customer/*, staff/*
  src/components/    Shells (navbar customer & staf), Orb, Chart, ui
docs/                PRD v1.0–v1.2, contoh impor, arah desain
```

## Pemetaan aturan bisnis utama

| Aturan | Lokasi |
|---|---|
| BR-01/02 batas waktu dan eskalasi tiket | `services/tiket.js`, `jobs/index.js` (jobEskalasi) |
| BR-03..07 status dan segmen | `services/rules.js` (`statusAktivitas`, `segmenFor`), jobHarian |
| BR-09/10/15 poin, tier, pengali | `services/rules.js` (`tierFor`, `poinTransaksi`), `services/poin.js` |
| BR-16/17 poin selamat datang dan referral | `routes/auth.js`, `services/poin.js` |
| BR-21/22 kode penukaran dan klaim tertunda | `routes/me.js`, `routes/kode.js`, jobHarian |
| BR-08/24/25/26 campaign dan reaktivasi | `services/campaign.js`, jobReaktivasi |
| BR-27 batas Uni Bot | `routes/chat.js` |
| BR-30 hapus akun | `routes/me.js`, `routes/customers.js` |

Nilai semua BR dapat diubah di **Admin → Pengaturan**.
