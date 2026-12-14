import { prisma } from '../db.js';
import { sendEmail } from './email.js';

export async function notifyCustomer(customerId, { jenis, judul, isi, tautan, email, transaksional = true }, tx = prisma) {
  await tx.notifikasi.create({ data: { penerimaTipe: 'CUSTOMER', penerimaId: customerId, jenis, judul, isi, tautan } });
  if (email) {
    const c = await tx.customer.findUnique({ where: { id: customerId } });
    if (!c || c.hapusAkunDiprosesPada) return;
    if (transaksional && !c.emailTransaksional) return;
    if (!transaksional && !c.berlanggananEmail) return;
    await sendEmail({ to: c.email, subject: judul, html: email, unsubscribeToken: transaksional ? null : c.tokenBerhentiLangganan });
  }
}

export async function notifyUsers(filter, { jenis, judul, isi, tautan }, tx = prisma) {
  const users = await tx.user.findMany({ where: { status: 'AKTIF', ...filter }, select: { id: true } });
  if (!users.length) return;
  await tx.notifikasi.createMany({ data: users.map((u) => ({ penerimaTipe: 'USER', penerimaId: u.id, jenis, judul, isi, tautan })) });
}
