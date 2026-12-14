-- Satu Uni Bot untuk dua brand: brand sesi chat diisi setelah dikenali.
ALTER TABLE "sesi_chat" ALTER COLUMN "brand" DROP NOT NULL;
