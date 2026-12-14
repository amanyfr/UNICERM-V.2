import { prisma } from '../db.js';
import { hubungkanTransaksi } from './poin.js';
import { notifyCustomer } from '../lib/notify.js';
import { KANAL_LABEL } from '../lib/util.js';

// FR-D11: transaksi WhatsApp terhubung lewat nomor WhatsApp yang sama.
export async function hubungkanWhatsapp(tx, customerId, noWa) {
  if (!noWa) return { jumlah: 0, poin: 0 };
  const list = await tx.transaksi.findMany({ where: { kanal: 'WHATSAPP', noWhatsapp: noWa, customerId: null, dibatalkanPada: null } });
  return hubungkanTransaksi(tx, customerId, list);
}

// FR-C14: tiket tanpa pemilik terhubung ke akun dengan email atau nomor WhatsApp yang sama.
export async function hubungkanTiket(tx, customer) {
  const kontak = [customer.email, customer.noWhatsapp].filter(Boolean);
  if (!kontak.length) return 0;
  const r = await tx.tiket.updateMany({ where: { customerId: null, kontak: { in: kontak } }, data: { customerId: customer.id } });
  return r.count;
}

// FR-D4, FR-D5, BR-13, BR-22: klaim pesanan marketplace.
export async function prosesKlaim(tx, klaim) {
  const t = await tx.transaksi.findUnique({ where: { kanal_nomorPesanan: { kanal: klaim.kanal, nomorPesanan: klaim.nomorPesanan } } });
  if (!t) return { status: 'MENUNGGU' };
  const gagal = async (catatan) => {
    await tx.klaimPesanan.update({ where: { id: klaim.id }, data: { status: 'GAGAL', catatan, diprosesPada: new Date() } });
    await notifyCustomer(klaim.customerId, { jenis: 'klaim', judul: 'Klaim pesanan gagal', isi: `${klaim.nomorPesanan}: ${catatan}`, tautan: '/klaim' }, tx);
    return { status: 'GAGAL', catatan };
  };
  if (t.dibatalkanPada) return gagal('Pesanan ini dibatalkan.');
  if (t.customerId && t.customerId !== klaim.customerId) return gagal('Nomor pesanan sudah diklaim akun lain.');
  if (t.customerId === klaim.customerId) return gagal('Pesanan ini sudah terhubung ke akunmu.');
  let list = [t];
  if (t.usernameMarketplace) {
    const milikLain = await tx.transaksi.findFirst({ where: { kanal: t.kanal, usernameMarketplace: t.usernameMarketplace, customerId: { not: null, notIn: [klaim.customerId] } } });
    if (milikLain) return gagal(`Username ${KANAL_LABEL[t.kanal]} ini sudah terhubung ke akun lain.`);
    list = await tx.transaksi.findMany({ where: { kanal: t.kanal, usernameMarketplace: t.usernameMarketplace, customerId: null, dibatalkanPada: null } });
  }
  const hasil = await hubungkanTransaksi(tx, klaim.customerId, list);
  await tx.klaimPesanan.update({ where: { id: klaim.id }, data: { status: 'BERHASIL', diprosesPada: new Date(), catatan: `${hasil.jumlah} pesanan · +${hasil.poin} poin` } });
  await notifyCustomer(klaim.customerId, {
    jenis: 'klaim', judul: 'Klaim pesanan berhasil', isi: `${klaim.nomorPesanan} dan ${hasil.jumlah - 1} pesanan lain terhubung · +${hasil.poin} poin`, tautan: '/klaim',
    email: `<h2>Klaim pesanan berhasil</h2><p>${hasil.jumlah} pesanan ${KANAL_LABEL[klaim.kanal]} terhubung ke akunmu dan kamu mendapat ${hasil.poin} poin.</p>`,
  }, tx);
  return { status: 'BERHASIL', ...hasil };
}

// FR-D10: cocokkan klaim tertunda setelah impor.
export async function cocokkanKlaimTertunda() {
  const pending = await prisma.klaimPesanan.findMany({ where: { status: 'MENUNGGU' }, orderBy: { dibuatPada: 'asc' } });
  let cocok = 0;
  for (const k of pending) {
    const r = await prisma.$transaction((tx) => prosesKlaim(tx, k), { timeout: 30000 });
    if (r.status !== 'MENUNGGU') cocok++;
  }
  return cocok;
}
