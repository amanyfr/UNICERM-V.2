import { getSettings } from '../lib/settings.js';
import { addHours } from '../lib/time.js';
import { nomorTiket, BRAND_LABEL } from '../lib/util.js';
import { notifyUsers, notifyCustomer } from '../lib/notify.js';
import { logAktivitas } from '../lib/log.js';
import { PRIORITAS_KATEGORI, naikSatu } from './rules.js';

// FR-C1, BR-01, BR-28: buat tiket dengan kategori, prioritas, dan batas waktu.
export async function buatTiket(tx, data, pelaku) {
  const s = await getSettings();
  let prioritas = data.prioritas || PRIORITAS_KATEGORI[data.kategori] || 'SEDANG';
  if (data.mendesak && !data.prioritas) prioritas = naikSatu(prioritas);
  const now = new Date();
  const t = await tx.tiket.create({
    data: {
      customerId: data.customerId ?? null, namaKontak: data.namaKontak, kontak: data.kontak,
      sesiChatId: data.sesiChatId ?? null, kanalAsal: data.kanalAsal, brand: data.brand,
      nomorPesanan: data.nomorPesanan || null, judul: data.judul, kategori: data.kategori, prioritas,
      batasWaktu: addHours(now, s['BR-01']), dibuatPada: now,
    },
  });
  const nomor = nomorTiket(t.id);
  await tx.tiket.update({ where: { id: t.id }, data: { nomorTiket: nomor } });
  const pembuka = [];
  if (data.keluhan) pembuka.push({ tiketId: t.id, pengirimTipe: 'CUSTOMER', pengirimId: data.customerId ?? null, pengirimNama: data.namaKontak, isi: data.keluhan });
  pembuka.push({ tiketId: t.id, pengirimTipe: 'SISTEM', isi: `Tiket ${nomor} dibuat${data.kanalAsal === 'WEBSITE' ? ' oleh Uni Bot' : ''} dan masuk antrean CS.` });
  await tx.pesanTiket.createMany({ data: pembuka });
  // FR-C11: notifikasi in-app ke CS saat tiket baru masuk.
  await notifyUsers({ role: 'CS' }, { jenis: 'tiket', judul: `Tiket baru ${nomor}`, isi: `${data.judul} · ${BRAND_LABEL[data.brand]}`, tautan: `/cs/tiket/${t.id}` }, tx);
  if (t.customerId) {
    await notifyCustomer(t.customerId, { jenis: 'tiket', judul: `Tiket ${nomor} dibuat`, isi: `Dibalas paling lambat ${s['BR-01']} jam sejak dibuat.`, tautan: `/tiket/${t.id}` }, tx);
  }
  await logAktivitas(pelaku, 'membuat tiket', 'Tiket', nomor, { kategori: data.kategori, prioritas, kanal: data.kanalAsal }, tx);
  return { ...t, nomorTiket: nomor, prioritas };
}

export async function eskalasi(tx, tiket, alasan, pelaku) {
  if (tiket.tereskalasi || tiket.status === 'SELESAI') return false;
  await tx.tiket.update({ where: { id: tiket.id }, data: { tereskalasi: true, eskalasiPada: new Date(), alasanEskalasi: alasan } });
  await tx.pesanTiket.create({ data: { tiketId: tiket.id, pengirimTipe: 'SISTEM', isi: alasan === 'OTOMATIS' ? 'Tiket dieskalasi otomatis ke Admin karena sisa waktu menipis.' : `Tiket dieskalasi ke Admin oleh ${pelaku?.nama || 'CS'}.`, catatanInternal: true } });
  await notifyUsers({ role: 'ADMIN' }, { jenis: 'eskalasi', judul: `Eskalasi ${tiket.nomorTiket}`, isi: tiket.judul, tautan: `/admin/tiket/${tiket.id}` }, tx);
  await logAktivitas(pelaku, alasan === 'OTOMATIS' ? 'eskalasi otomatis' : 'mengeskalasi tiket', 'Tiket', tiket.nomorTiket, { sebelum: { tereskalasi: false }, sesudah: { tereskalasi: true } }, tx);
  return true;
}
