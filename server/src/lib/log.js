import { prisma } from '../db.js';
// NFR-12: catat pelaku, waktu, serta nilai sebelum dan sesudah.
export async function logAktivitas(pelaku, aksi, objek, objekId, detail, tx = prisma) {
  const p = pelaku || { tipe: 'SISTEM' };
  await tx.logAktivitas.create({
    data: {
      pelakuTipe: p.tipe, pelakuId: p.id ?? null, pelakuNama: p.nama ?? (p.tipe === 'SISTEM' ? 'Sistem' : null),
      aksi, objek, objekId: objekId == null ? null : String(objekId), detail: detail ?? undefined,
    },
  });
}
export const SISTEM = { tipe: 'SISTEM', nama: 'Sistem' };
export const actorOf = (req) => req.user ? { tipe: req.user.kind === 'customer' ? 'CUSTOMER' : 'USER', id: req.user.id, nama: req.user.nama } : SISTEM;
