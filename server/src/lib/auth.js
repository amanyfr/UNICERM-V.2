import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { HttpError } from './http.js';

const COOKIE = 'unicerm_sesi';
// NFR-03: JWT di cookie httpOnly, Secure (di produksi), SameSite=Lax. 7 hari untuk customer, 8 jam untuk staf.
export function setSession(res, payload) {
  const isCustomer = payload.kind === 'customer';
  const maxAge = isCustomer ? 7 * 24 * 3600e3 : 8 * 3600e3;
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: Math.floor(maxAge / 1000) });
  res.cookie(COOKIE, token, { httpOnly: true, secure: config.isProd, sameSite: 'lax', maxAge, path: '/' });
}
export function clearSession(res) { res.clearCookie(COOKIE, { path: '/' }); }

export async function attachUser(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  try {
    const p = jwt.verify(token, config.jwtSecret);
    if (p.kind === 'customer') {
      const c = await prisma.customer.findUnique({ where: { id: p.id }, select: { id: true, nama: true, username: true, hapusAkunDiprosesPada: true } });
      if (c && !c.hapusAkunDiprosesPada) req.user = { kind: 'customer', id: c.id, nama: c.nama, username: c.username };
    } else if (p.kind === 'staff') {
      const u = await prisma.user.findUnique({ where: { id: p.id }, select: { id: true, nama: true, role: true, status: true, username: true } });
      if (u && u.status === 'AKTIF') req.user = { kind: 'staff', id: u.id, nama: u.nama, role: u.role, username: u.username };
    }
  } catch { /* token tidak valid: anggap belum login */ }
  next();
}

// NFR-01: setiap endpoint memeriksa peran pengguna.
export const requireCustomer = (req, _res, next) =>
  req.user?.kind === 'customer' ? next() : next(new HttpError(401, 'Silakan masuk sebagai customer'));
export const requireStaff = (...roles) => (req, _res, next) => {
  if (req.user?.kind !== 'staff') return next(new HttpError(401, 'Silakan masuk sebagai staf'));
  if (roles.length && !roles.includes(req.user.role)) return next(new HttpError(403, 'Menu ini khusus ' + roles.join(' atau ')));
  next();
};
export const requireAdmin = requireStaff('ADMIN');
export const isAdmin = (req) => req.user?.kind === 'staff' && req.user.role === 'ADMIN';
