import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { ah, bad, notFound, int } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';

// FR-G4: Admin mengelola akun CS dan Admin.
const r = Router();
r.use(requireAdmin);
const pilih = { id: true, nama: true, username: true, email: true, role: true, status: true, loginTerakhir: true, dibuatPada: true };
r.get('/', ah(async (_req, res) => res.json({ akun: await prisma.user.findMany({ select: pilih, orderBy: { id: 'asc' } }) })));
r.post('/', ah(async (req, res) => {
  const b = req.body;
  const username = String(b.username || '').trim().toLowerCase();
  const email = String(b.email || '').trim().toLowerCase();
  if (!String(b.nama || '').trim()) throw bad('Nama wajib diisi');
  if (!/^[a-z0-9._]{3,30}$/.test(username)) throw bad('Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('Format email tidak valid');
  if (!['CS', 'ADMIN'].includes(b.role)) throw bad('Pilih peran');
  if (!b.password || b.password.length < 8) throw bad('Password minimal 8 karakter');
  if (await prisma.user.findFirst({ where: { OR: [{ username }, { email }] } }) || await prisma.customer.findFirst({ where: { OR: [{ username }, { email }] } })) throw bad('Username atau email sudah dipakai');
  const u = await prisma.user.create({ data: { nama: b.nama.trim(), username, email, role: b.role, passwordHash: await bcrypt.hash(b.password, 10) }, select: pilih });
  await logAktivitas(actorOf(req), 'membuat akun staf', 'User', u.id, { sesudah: { username, role: u.role } });
  res.json({ akun: u });
}));
r.patch('/:id', ah(async (req, res) => {
  const lama = await prisma.user.findUnique({ where: { id: int(req.params.id) } });
  if (!lama) throw notFound();
  const data = {};
  if (req.body.nama) data.nama = String(req.body.nama).trim();
  if (req.body.role && ['CS', 'ADMIN'].includes(req.body.role)) data.role = req.body.role;
  if (req.body.status && ['AKTIF', 'NONAKTIF'].includes(req.body.status)) data.status = req.body.status;
  if (lama.id === req.user.id && (data.status === 'NONAKTIF' || data.role === 'CS')) throw bad('Tidak bisa menonaktifkan atau menurunkan peran akun sendiri');
  if (req.body.password) { if (req.body.password.length < 8) throw bad('Password minimal 8 karakter'); data.passwordHash = await bcrypt.hash(req.body.password, 10); }
  const u = await prisma.user.update({ where: { id: lama.id }, data, select: pilih });
  await logAktivitas(actorOf(req), 'mengubah akun staf', 'User', u.id, { sebelum: { nama: lama.nama, role: lama.role, status: lama.status }, sesudah: { ...data, passwordHash: data.passwordHash ? '(diubah)' : undefined } });
  res.json({ akun: u });
}));
export default r;
