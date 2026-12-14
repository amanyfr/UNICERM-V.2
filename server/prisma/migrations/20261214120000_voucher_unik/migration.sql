-- AlterTable
ALTER TABLE "penawaran" ADD COLUMN     "dipakai_oleh" INTEGER,
ADD COLUMN     "dipakai_pada" TIMESTAMP(3),
ADD COLUMN     "kode_voucher" TEXT,
ADD COLUMN     "transaksi_voucher_id" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "penawaran_kode_voucher_key" ON "penawaran"("kode_voucher");

-- AddForeignKey
ALTER TABLE "penawaran" ADD CONSTRAINT "penawaran_dipakai_oleh_fkey" FOREIGN KEY ("dipakai_oleh") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penawaran" ADD CONSTRAINT "penawaran_transaksi_voucher_id_fkey" FOREIGN KEY ("transaksi_voucher_id") REFERENCES "transaksi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

