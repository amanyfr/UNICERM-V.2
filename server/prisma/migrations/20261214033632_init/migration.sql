-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CS', 'ADMIN');

-- CreateEnum
CREATE TYPE "StatusAkun" AS ENUM ('AKTIF', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "Brand" AS ENUM ('UNI_SMILES', 'UNI_GIFT_STUDIO');

-- CreateEnum
CREATE TYPE "BrandBenefit" AS ENUM ('UNI_SMILES', 'UNI_GIFT_STUDIO', 'SEMUA');

-- CreateEnum
CREATE TYPE "Kanal" AS ENUM ('WEBSITE', 'WHATSAPP', 'SHOPEE', 'TIKTOK_SHOP');

-- CreateEnum
CREATE TYPE "Tier" AS ENUM ('BRONZE', 'SILVER', 'GOLD');

-- CreateEnum
CREATE TYPE "Segmen" AS ENUM ('PROSPEK', 'TIDAK_AKTIF', 'BERISIKO', 'BARU', 'LOYAL', 'REGULER');

-- CreateEnum
CREATE TYPE "StatusAktivitas" AS ENUM ('BELUM_BERTRANSAKSI', 'AKTIF', 'MULAI_PASIF', 'TIDAK_AKTIF');

-- CreateEnum
CREATE TYPE "MetodeDaftar" AS ENUM ('EMAIL', 'GOOGLE');

-- CreateEnum
CREATE TYPE "StatusLead" AS ENUM ('BARU', 'DIHUBUNGI', 'MENJADI_CUSTOMER');

-- CreateEnum
CREATE TYPE "JenisChat" AS ENUM ('PERTANYAAN', 'KELUHAN');

-- CreateEnum
CREATE TYPE "HasilChat" AS ENUM ('TERJAWAB', 'SELESAI_OLEH_AI', 'TIKET', 'DITINGGALKAN');

-- CreateEnum
CREATE TYPE "PengirimChat" AS ENUM ('CUSTOMER', 'AI');

-- CreateEnum
CREATE TYPE "UmpanBalik" AS ENUM ('SUKA', 'TIDAK_SUKA');

-- CreateEnum
CREATE TYPE "StatusKlaimTransaksi" AS ENUM ('BELUM_TERHUBUNG', 'TERHUBUNG');

-- CreateEnum
CREATE TYPE "StatusKlaim" AS ENUM ('MENUNGGU', 'BERHASIL', 'GAGAL');

-- CreateEnum
CREATE TYPE "KategoriTiket" AS ENUM ('PRODUK_RUSAK', 'PEMBAYARAN', 'PHOTOBOOTH', 'PESANAN', 'LAINNYA', 'POIN_AKUN');

-- CreateEnum
CREATE TYPE "Prioritas" AS ENUM ('TINGGI', 'SEDANG', 'RENDAH');

-- CreateEnum
CREATE TYPE "StatusTiket" AS ENUM ('BARU', 'DIPROSES', 'SELESAI');

-- CreateEnum
CREATE TYPE "AlasanEskalasi" AS ENUM ('MANUAL', 'OTOMATIS');

-- CreateEnum
CREATE TYPE "PengirimTiket" AS ENUM ('CUSTOMER', 'CS', 'ADMIN', 'SISTEM');

-- CreateEnum
CREATE TYPE "SumberPoin" AS ENUM ('TRANSAKSI', 'SELAMAT_DATANG', 'REFERRAL', 'CAMPAIGN', 'PENUKARAN', 'PENGEMBALIAN', 'PEMBATALAN');

-- CreateEnum
CREATE TYPE "PeriodeKuota" AS ENUM ('TIDAK_ADA', 'TAHUNAN');

-- CreateEnum
CREATE TYPE "StatusBenefit" AS ENUM ('AKTIF', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "StatusPenukaran" AS ENUM ('AKTIF', 'DIPAKAI', 'KEDALUWARSA', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "JenisCampaign" AS ENUM ('CAMPAIGN', 'REAKTIVASI');

-- CreateEnum
CREATE TYPE "JenisPenawaran" AS ENUM ('DISKON', 'BONUS_UPGRADE', 'POIN_EKSTRA', 'LINTAS_BRAND');

-- CreateEnum
CREATE TYPE "StatusCampaign" AS ENUM ('DRAFT', 'DISETUJUI', 'TERKIRIM');

-- CreateEnum
CREATE TYPE "StatusPenawaran" AS ENUM ('TERKIRIM', 'DIKLAIM', 'KEDALUWARSA');

-- CreateEnum
CREATE TYPE "PenerimaTipe" AS ENUM ('CUSTOMER', 'USER');

-- CreateEnum
CREATE TYPE "PelakuTipe" AS ENUM ('USER', 'CUSTOMER', 'SISTEM');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "status" "StatusAkun" NOT NULL DEFAULT 'AKTIF',
    "login_terakhir" TIMESTAMP(3),
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT,
    "google_id" TEXT,
    "metode_daftar" "MetodeDaftar" NOT NULL DEFAULT 'EMAIL',
    "profil_lengkap" BOOLEAN NOT NULL DEFAULT false,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "no_whatsapp" TEXT,
    "tier" "Tier" NOT NULL DEFAULT 'BRONZE',
    "segmen" "Segmen" NOT NULL DEFAULT 'PROSPEK',
    "status_aktivitas" "StatusAktivitas" NOT NULL DEFAULT 'BELUM_BERTRANSAKSI',
    "total_poin_terkumpul" INTEGER NOT NULL DEFAULT 0,
    "saldo_poin" INTEGER NOT NULL DEFAULT 0,
    "kode_referral" TEXT NOT NULL,
    "direferensikan_oleh" INTEGER,
    "referral_diberikan" BOOLEAN NOT NULL DEFAULT false,
    "persetujuan_data_pada" TIMESTAMP(3),
    "versi_persetujuan" TEXT,
    "berlangganan_email" BOOLEAN NOT NULL DEFAULT true,
    "email_transaksional" BOOLEAN NOT NULL DEFAULT true,
    "token_berhenti_langganan" TEXT NOT NULL,
    "hapus_akun_diminta_pada" TIMESTAMP(3),
    "hapus_akun_diproses_pada" TIMESTAMP(3),
    "tanggal_daftar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "transaksi_terakhir_pada" TIMESTAMP(3),

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "kontak" TEXT NOT NULL,
    "brand" "Brand" NOT NULL,
    "minat" TEXT NOT NULL,
    "sesi_chat_id" INTEGER,
    "status" "StatusLead" NOT NULL DEFAULT 'BARU',
    "customer_id" INTEGER,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesi_chat" (
    "id" SERIAL NOT NULL,
    "token_tamu" TEXT NOT NULL,
    "brand" "Brand" NOT NULL,
    "customer_id" INTEGER,
    "jenis" "JenisChat",
    "hasil" "HasilChat",
    "puas" BOOLEAN,
    "tahap" TEXT NOT NULL DEFAULT 'awal',
    "konteks" JSONB NOT NULL DEFAULT '{}',
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aktivitas_terakhir" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ditutup_pada" TIMESTAMP(3),

    CONSTRAINT "sesi_chat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pesan_chat" (
    "id" SERIAL NOT NULL,
    "sesi_chat_id" INTEGER NOT NULL,
    "pengirim" "PengirimChat" NOT NULL,
    "isi" TEXT NOT NULL,
    "umpan_balik" "UmpanBalik",
    "data" JSONB,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pesan_chat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "basis_pengetahuan" (
    "id" SERIAL NOT NULL,
    "brand" "Brand" NOT NULL,
    "kategori" TEXT NOT NULL,
    "pertanyaan" TEXT NOT NULL,
    "jawaban" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "diperbarui_pada" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "basis_pengetahuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaksi" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER,
    "kanal" "Kanal" NOT NULL,
    "brand" "Brand" NOT NULL,
    "nomor_pesanan" TEXT NOT NULL,
    "username_marketplace" TEXT,
    "no_whatsapp" TEXT,
    "produk" TEXT,
    "nilai" INTEGER NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "status_klaim" "StatusKlaimTransaksi" NOT NULL DEFAULT 'BELUM_TERHUBUNG',
    "poin_diberikan" INTEGER NOT NULL DEFAULT 0,
    "batch_impor_id" INTEGER,
    "dibatalkan_pada" TIMESTAMP(3),
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "klaim_pesanan" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "kanal" "Kanal" NOT NULL,
    "nomor_pesanan" TEXT NOT NULL,
    "status" "StatusKlaim" NOT NULL DEFAULT 'MENUNGGU',
    "catatan" TEXT,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diproses_pada" TIMESTAMP(3),

    CONSTRAINT "klaim_pesanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batch_impor" (
    "id" SERIAL NOT NULL,
    "kanal" "Kanal" NOT NULL,
    "nama_file" TEXT NOT NULL,
    "jumlah_baris" INTEGER NOT NULL,
    "berhasil" INTEGER NOT NULL,
    "dilewati" INTEGER NOT NULL,
    "gagal" INTEGER NOT NULL,
    "ringkasan_error" JSONB NOT NULL DEFAULT '[]',
    "diimpor_oleh" INTEGER NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batch_impor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tiket" (
    "id" SERIAL NOT NULL,
    "nomor_tiket" TEXT,
    "customer_id" INTEGER,
    "nama_kontak" TEXT NOT NULL,
    "kontak" TEXT NOT NULL,
    "sesi_chat_id" INTEGER,
    "kanal_asal" "Kanal" NOT NULL,
    "brand" "Brand" NOT NULL,
    "nomor_pesanan" TEXT,
    "judul" TEXT NOT NULL,
    "kategori" "KategoriTiket" NOT NULL,
    "prioritas" "Prioritas" NOT NULL,
    "status" "StatusTiket" NOT NULL DEFAULT 'BARU',
    "tereskalasi" BOOLEAN NOT NULL DEFAULT false,
    "eskalasi_pada" TIMESTAMP(3),
    "alasan_eskalasi" "AlasanEskalasi",
    "terlambat" BOOLEAN NOT NULL DEFAULT false,
    "batas_waktu" TIMESTAMP(3) NOT NULL,
    "ditangani_oleh" INTEGER,
    "solusi" TEXT,
    "skor_penilaian" INTEGER,
    "komentar_penilaian" TEXT,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ditutup_pada" TIMESTAMP(3),

    CONSTRAINT "tiket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pesan_tiket" (
    "id" SERIAL NOT NULL,
    "tiket_id" INTEGER NOT NULL,
    "pengirim_tipe" "PengirimTiket" NOT NULL,
    "pengirim_id" INTEGER,
    "pengirim_nama" TEXT,
    "isi" TEXT NOT NULL,
    "catatan_internal" BOOLEAN NOT NULL DEFAULT false,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pesan_tiket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riwayat_poin" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "sumber" "SumberPoin" NOT NULL,
    "referensi_id" INTEGER,
    "keterangan" TEXT,
    "jumlah" INTEGER NOT NULL,
    "saldo_setelah" INTEGER NOT NULL,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "riwayat_poin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "benefit" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT,
    "brand" "BrandBenefit" NOT NULL,
    "poin_dibutuhkan" INTEGER NOT NULL,
    "khusus_tier" "Tier",
    "kuota_per_customer" INTEGER,
    "periode_kuota" "PeriodeKuota" NOT NULL DEFAULT 'TIDAK_ADA',
    "status" "StatusBenefit" NOT NULL DEFAULT 'AKTIF',

    CONSTRAINT "benefit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penukaran" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "benefit_id" INTEGER NOT NULL,
    "poin" INTEGER NOT NULL,
    "kode" TEXT NOT NULL,
    "status" "StatusPenukaran" NOT NULL DEFAULT 'AKTIF',
    "berlaku_sampai" TIMESTAMP(3) NOT NULL,
    "dipakai_pada" TIMESTAMP(3),
    "diverifikasi_oleh" INTEGER,
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penukaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "jenis" "JenisCampaign" NOT NULL DEFAULT 'CAMPAIGN',
    "segmen_target" "Segmen"[],
    "brand_target" "Brand",
    "jenis_penawaran" "JenisPenawaran" NOT NULL,
    "materi_judul" TEXT NOT NULL DEFAULT '',
    "materi_isi" TEXT NOT NULL DEFAULT '',
    "kode_voucher" TEXT,
    "poin_ekstra" INTEGER,
    "gold_lebih_dulu" BOOLEAN NOT NULL DEFAULT false,
    "status" "StatusCampaign" NOT NULL DEFAULT 'DRAFT',
    "disetujui_oleh" INTEGER,
    "disetujui_pada" TIMESTAMP(3),
    "tanggal_kirim" TIMESTAMP(3),
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penawaran" (
    "id" SERIAL NOT NULL,
    "campaign_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "status" "StatusPenawaran" NOT NULL DEFAULT 'TERKIRIM',
    "dikirim_pada" TIMESTAMP(3) NOT NULL,
    "email_terkirim_pada" TIMESTAMP(3),
    "diklaim_pada" TIMESTAMP(3),
    "pengingat_dikirim_pada" TIMESTAMP(3),
    "berlaku_sampai" TIMESTAMP(3) NOT NULL,
    "transaksi_poin_ekstra_id" INTEGER,

    CONSTRAINT "penawaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" SERIAL NOT NULL,
    "penerima_tipe" "PenerimaTipe" NOT NULL,
    "penerima_id" INTEGER NOT NULL,
    "jenis" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "tautan" TEXT,
    "dibaca_pada" TIMESTAMP(3),
    "dibuat_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengaturan" (
    "kunci" TEXT NOT NULL,
    "nilai" JSONB NOT NULL,
    "tipe" TEXT NOT NULL,
    "keterangan" TEXT NOT NULL,
    "diperbarui_oleh" INTEGER,
    "diperbarui_pada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengaturan_pkey" PRIMARY KEY ("kunci")
);

-- CreateTable
CREATE TABLE "token_atur_ulang_password" (
    "id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "berlaku_sampai" TIMESTAMP(3) NOT NULL,
    "dipakai_pada" TIMESTAMP(3),

    CONSTRAINT "token_atur_ulang_password_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_aktivitas" (
    "id" SERIAL NOT NULL,
    "pelaku_tipe" "PelakuTipe" NOT NULL,
    "pelaku_id" INTEGER,
    "pelaku_nama" TEXT,
    "aksi" TEXT NOT NULL,
    "objek" TEXT NOT NULL,
    "objek_id" TEXT,
    "detail" JSONB,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_aktivitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_run" (
    "kunci" TEXT NOT NULL,
    "terakhir" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_run_pkey" PRIMARY KEY ("kunci")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "customers_username_key" ON "customers"("username");

-- CreateIndex
CREATE UNIQUE INDEX "customers_google_id_key" ON "customers"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "customers_email_key" ON "customers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "customers_no_whatsapp_key" ON "customers"("no_whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "customers_kode_referral_key" ON "customers"("kode_referral");

-- CreateIndex
CREATE UNIQUE INDEX "customers_token_berhenti_langganan_key" ON "customers"("token_berhenti_langganan");

-- CreateIndex
CREATE INDEX "sesi_chat_token_tamu_idx" ON "sesi_chat"("token_tamu");

-- CreateIndex
CREATE INDEX "transaksi_username_marketplace_idx" ON "transaksi"("username_marketplace");

-- CreateIndex
CREATE INDEX "transaksi_no_whatsapp_idx" ON "transaksi"("no_whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "transaksi_kanal_nomor_pesanan_key" ON "transaksi"("kanal", "nomor_pesanan");

-- CreateIndex
CREATE UNIQUE INDEX "tiket_nomor_tiket_key" ON "tiket"("nomor_tiket");

-- CreateIndex
CREATE UNIQUE INDEX "penukaran_kode_key" ON "penukaran"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "penawaran_campaign_id_customer_id_key" ON "penawaran"("campaign_id", "customer_id");

-- CreateIndex
CREATE INDEX "notifikasi_penerima_tipe_penerima_id_idx" ON "notifikasi"("penerima_tipe", "penerima_id");

-- CreateIndex
CREATE UNIQUE INDEX "token_atur_ulang_password_token_hash_key" ON "token_atur_ulang_password"("token_hash");

-- CreateIndex
CREATE INDEX "log_aktivitas_waktu_idx" ON "log_aktivitas"("waktu");

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_direferensikan_oleh_fkey" FOREIGN KEY ("direferensikan_oleh") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_sesi_chat_id_fkey" FOREIGN KEY ("sesi_chat_id") REFERENCES "sesi_chat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi_chat" ADD CONSTRAINT "sesi_chat_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pesan_chat" ADD CONSTRAINT "pesan_chat_sesi_chat_id_fkey" FOREIGN KEY ("sesi_chat_id") REFERENCES "sesi_chat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_batch_impor_id_fkey" FOREIGN KEY ("batch_impor_id") REFERENCES "batch_impor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "klaim_pesanan" ADD CONSTRAINT "klaim_pesanan_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_impor" ADD CONSTRAINT "batch_impor_diimpor_oleh_fkey" FOREIGN KEY ("diimpor_oleh") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiket" ADD CONSTRAINT "tiket_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiket" ADD CONSTRAINT "tiket_sesi_chat_id_fkey" FOREIGN KEY ("sesi_chat_id") REFERENCES "sesi_chat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiket" ADD CONSTRAINT "tiket_ditangani_oleh_fkey" FOREIGN KEY ("ditangani_oleh") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pesan_tiket" ADD CONSTRAINT "pesan_tiket_tiket_id_fkey" FOREIGN KEY ("tiket_id") REFERENCES "tiket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat_poin" ADD CONSTRAINT "riwayat_poin_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penukaran" ADD CONSTRAINT "penukaran_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penukaran" ADD CONSTRAINT "penukaran_benefit_id_fkey" FOREIGN KEY ("benefit_id") REFERENCES "benefit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penukaran" ADD CONSTRAINT "penukaran_diverifikasi_oleh_fkey" FOREIGN KEY ("diverifikasi_oleh") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign" ADD CONSTRAINT "campaign_disetujui_oleh_fkey" FOREIGN KEY ("disetujui_oleh") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penawaran" ADD CONSTRAINT "penawaran_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penawaran" ADD CONSTRAINT "penawaran_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_atur_ulang_password" ADD CONSTRAINT "token_atur_ulang_password_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
