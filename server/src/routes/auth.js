import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { ah, bad, HttpError } from '../lib/http.js';
import { setSession, clearSession } from '../lib/auth.js';
import { getSettings } from '../lib/settings.js';
import { randomCode, randomToken, sha256 } from '../lib/util.js';
import { logAktivitas } from '../lib/log.js';
import { sendEmail } from '../lib/email.js';
import { ubahPoin, withTx } from '../services/poin.js';
import { hubungkanTiket } from '../services/linking.js';

const r = Router();
export const VERSI_PERSETUJUAN = 'v1.1';
const USERNAME_RE = /^[a-z0-9._]{3,30}$/; // BR-31
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// NFR-02: maksimal 5 percobaan gagal per 15 menit per akun dan per IP.
const gagal = new Map();
function cekBatas(keys) {
  const now = Date.now();
  for (const k of keys) {
    const list = (gagal.get(k) || []).filter((t) => now - t < 15 * 60e3);
    gagal.set(k, list);
    if (list.length >= 5) throw new HttpError(429, 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');
  }
}
const catatGagal = (keys) => keys.forEach((k) => gagal.set(k, [...(gagal.get(k) || []), Date.now()]));
export const resetBatasLogin = () => gagal.clear();

async function kodeReferralUnik() {
  for (;;) {
    const k = randomCode(6);
    if (!(await prisma.customer.findUnique({ where: { kodeReferral: k } }))) return k;
  }
}
async function usernameUnik(base) {
  let b = base.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 24) || 'customer';
  if (b.length < 3) b = b + 'user';
  let u = b; let i = 1;
  while (await prisma.customer.findUnique({ where: { username: u } }) || await prisma.user.findUnique({ where: { username: u } })) u = `${b}${++i}`;
  return u;
}

// Membuat akun customer baru: poin selamat datang (BR-16), referral (FR-A6), persetujuan data (FR-A2), hubungkan tiket (FR-C14).
async function buatCustomer(data, guestToken) {
  const s = await getSettings();
  let referrer = null;
  if (data.kodeReferral) {
    referrer = await prisma.customer.findUnique({ where: { kodeReferral: data.kodeReferral.trim().toUpperCase() } });
    if (!referrer) throw bad('Kode referral tidak ditemukan');
  }
  const kode = await kodeReferralUnik();
  return withTx(async (tx) => {
    const c = await tx.customer.create({
      data: {
        username: data.username, nama: data.nama, email: data.email, passwordHash: data.passwordHash ?? null,
        googleId: data.googleId ?? null, metodeDaftar: data.googleId ? 'GOOGLE' : 'EMAIL',
        kodeReferral: kode, direferensikanOlehId: referrer?.id ?? null, tokenBerhentiLangganan: randomToken(16),
        persetujuanDataPada: new Date(), versiPersetujuan: VERSI_PERSETUJUAN,
      },
    });
    if (s['BR-16'] > 0) await ubahPoin(tx, c.id, s['BR-16'], 'SELAMAT_DATANG', null, 'Poin selamat datang');
    await hubungkanTiket(tx, c);
    if (guestToken) await tx.sesiChat.updateMany({ where: { tokenTamu: guestToken, customerId: null }, data: { customerId: c.id } });
    await tx.notifikasi.create({ data: { penerimaTipe: 'CUSTOMER', penerimaId: c.id, jenis: 'poin', judul: `Selamat datang! +${s['BR-16']} poin`, isi: 'Lengkapi profilmu agar transaksi WhatsApp tercatat otomatis.', tautan: '/profil' } });
    await logAktivitas({ tipe: 'CUSTOMER', id: c.id, nama: c.nama }, 'mendaftar', 'Customer', c.id, { metode: c.metodeDaftar, versiPersetujuan: VERSI_PERSETUJUAN }, tx);
    return c;
  });
}

r.get('/config', (_req, res) => res.json({ googleClientId: config.googleClientId || null, versiPersetujuan: VERSI_PERSETUJUAN }));

r.post('/daftar', ah(async (req, res) => {
  const { nama, password, setuju, kodeReferral, guestToken } = req.body;
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!nama?.trim()) throw bad('Nama lengkap wajib diisi');
  if (!USERNAME_RE.test(username)) throw bad('Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah');
  if (!EMAIL_RE.test(email)) throw bad('Format email tidak valid');
  if (!password || password.length < 8) throw bad('Password minimal 8 karakter');
  if (!setuju) throw bad('Setujui Ketentuan Layanan dan Kebijakan Privasi terlebih dulu');
  if (await prisma.customer.findUnique({ where: { username } }) || await prisma.user.findUnique({ where: { username } })) throw bad('Username sudah dipakai');
  if (await prisma.customer.findUnique({ where: { email } })) throw bad('Email sudah terdaftar. Silakan masuk.');
  const c = await buatCustomer({ nama: nama.trim(), username, email, passwordHash: await bcrypt.hash(password, 10), kodeReferral }, guestToken);
  setSession(res, { kind: 'customer', id: c.id });
  res.json({ ok: true, user: { kind: 'customer', id: c.id, nama: c.nama, username: c.username, profilLengkap: false } });
}));

r.post('/masuk', ah(async (req, res) => {
  const identitas = String(req.body.identitas || '').trim().toLowerCase();
  const { password, guestToken } = req.body;
  if (!identitas || !password) throw bad('Isi email atau username dan password dulu.');
  const keys = ['acc:' + identitas, 'ip:' + req.ip];
  cekBatas(keys);
  const salah = () => { catatGagal(keys); return new HttpError(401, 'Email/username atau password salah.'); };
  const where = identitas.includes('@') ? { email: identitas } : { username: identitas };
  const staff = await prisma.user.findUnique({ where });
  if (staff) {
    if (staff.status !== 'AKTIF' || !(await bcrypt.compare(password, staff.passwordHash))) throw salah();
    await prisma.user.update({ where: { id: staff.id }, data: { loginTerakhir: new Date() } });
    setSession(res, { kind: 'staff', id: staff.id });
    await logAktivitas({ tipe: 'USER', id: staff.id, nama: staff.nama }, 'masuk', 'User', staff.id);
    return res.json({ ok: true, user: { kind: 'staff', id: staff.id, nama: staff.nama, role: staff.role } });
  }
  const c = await prisma.customer.findUnique({ where });
  if (!c || !c.passwordHash || c.hapusAkunDiprosesPada || !(await bcrypt.compare(password, c.passwordHash))) throw salah();
  if (guestToken) await prisma.sesiChat.updateMany({ where: { tokenTamu: guestToken, customerId: null }, data: { customerId: c.id } }); // FR-B10
  setSession(res, { kind: 'customer', id: c.id });
  res.json({ ok: true, user: { kind: 'customer', id: c.id, nama: c.nama, username: c.username, profilLengkap: c.profilLengkap } });
}));

// FR-A1b: login Google. Token ID diverifikasi di backend (NFR-03).
r.post('/google', ah(async (req, res) => {
  if (!config.googleClientId) throw bad('Login Google belum dikonfigurasi (GOOGLE_CLIENT_ID).');
  const client = new OAuth2Client(config.googleClientId);
  let p;
  try {
    const ticket = await client.verifyIdToken({ idToken: req.body.credential, audience: config.googleClientId });
    p = ticket.getPayload();
  } catch { throw new HttpError(401, 'Verifikasi Google gagal'); }
  if (!p.email_verified) throw bad('Email Google belum terverifikasi');
  const email = p.email.toLowerCase();
  let c = await prisma.customer.findUnique({ where: { googleId: p.sub } }) || await prisma.customer.findUnique({ where: { email } });
  let baru = false;
  if (c) {
    if (c.hapusAkunDiprosesPada) throw new HttpError(403, 'Akun ini sudah dihapus');
    if (!c.googleId) c = await prisma.customer.update({ where: { id: c.id }, data: { googleId: p.sub } });
  } else {
    if (await prisma.user.findUnique({ where: { email } })) throw bad('Email ini dipakai akun staf');
    c = await buatCustomer({ nama: p.name || email.split('@')[0], username: await usernameUnik(email.split('@')[0]), email, googleId: p.sub, kodeReferral: req.body.kodeReferral }, req.body.guestToken);
    baru = true;
  }
  if (req.body.guestToken) await prisma.sesiChat.updateMany({ where: { tokenTamu: req.body.guestToken, customerId: null }, data: { customerId: c.id } });
  setSession(res, { kind: 'customer', id: c.id });
  res.json({ ok: true, baru, user: { kind: 'customer', id: c.id, nama: c.nama, username: c.username, profilLengkap: c.profilLengkap } });
}));

r.get('/saya', ah(async (req, res) => {
  if (!req.user) return res.json({ user: null });
  if (req.user.kind === 'staff') return res.json({ user: req.user });
  const c = await prisma.customer.findUnique({ where: { id: req.user.id } });
  res.json({ user: { kind: 'customer', id: c.id, nama: c.nama, username: c.username, email: c.email, profilLengkap: c.profilLengkap, tier: c.tier, saldoPoin: c.saldoPoin } });
}));

r.post('/keluar', (req, res) => { clearSession(res); res.json({ ok: true }); });

// FR-A8: atur ulang password lewat email. Respons selalu sama agar email tidak bisa ditebak.
r.post('/lupa-password', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const c = email && await prisma.customer.findUnique({ where: { email } });
  if (c && !c.hapusAkunDiprosesPada) {
    const token = randomToken(24);
    await prisma.tokenAturUlangPassword.create({ data: { customerId: c.id, tokenHash: sha256(token), berlakuSampai: new Date(Date.now() + 60 * 60e3) } });
    await sendEmail({ to: c.email, subject: 'Atur ulang password UNICeRM', html: `<p>Halo ${c.nama},</p><p>Klik tautan berikut untuk membuat password baru (berlaku 60 menit):</p><p><a href="${config.appUrl}/atur-ulang-password/${token}">Atur ulang password</a></p>` });
  }
  res.json({ ok: true, pesan: 'Jika email terdaftar, tautan atur ulang password sudah dikirim.' });
}));

r.post('/atur-ulang-password', ah(async (req, res) => {
  const { token, password } = req.body;
  if (!password || password.length < 8) throw bad('Password minimal 8 karakter');
  const t = await prisma.tokenAturUlangPassword.findUnique({ where: { tokenHash: sha256(String(token || '')) } });
  if (!t || t.dipakaiPada || t.berlakuSampai < new Date()) throw bad('Tautan tidak valid atau sudah kedaluwarsa');
  await prisma.$transaction([
    prisma.tokenAturUlangPassword.update({ where: { id: t.id }, data: { dipakaiPada: new Date() } }),
    prisma.customer.update({ where: { id: t.customerId }, data: { passwordHash: await bcrypt.hash(password, 10) } }),
  ]);
  res.json({ ok: true });
}));

// FR-F10: berhenti berlangganan promo dari tautan email.
r.post('/berhenti-langganan/:token', ah(async (req, res) => {
  const c = await prisma.customer.findUnique({ where: { tokenBerhentiLangganan: req.params.token } });
  if (!c) throw bad('Tautan tidak valid');
  await prisma.customer.update({ where: { id: c.id }, data: { berlanggananEmail: false } });
  await logAktivitas({ tipe: 'CUSTOMER', id: c.id, nama: c.nama }, 'berhenti berlangganan promo', 'Customer', c.id, { sebelum: { berlanggananEmail: c.berlanggananEmail }, sesudah: { berlanggananEmail: false } });
  res.json({ ok: true, email: c.email });
}));

export default r;
