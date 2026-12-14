import crypto from 'node:crypto';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode(len = 6) {
  const b = crypto.randomBytes(len);
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHA[b[i] % ALPHA.length];
  return s;
}
export const randomToken = (n = 24) => crypto.randomBytes(n).toString('hex');
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Normalisasi nomor WhatsApp ke format 62xxxxxxxxxx.
export function normalizeWa(v) {
  if (!v) return null;
  let d = String(v).replace(/\D/g, '');
  if (!d) return null;
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d.length >= 10 && d.length <= 15 ? d : null;
}
// Tampilan sebagian untuk CS ("lihat terbatas").
export function maskEmail(e) {
  if (!e) return e;
  const [u, d] = e.split('@');
  return (u.length <= 2 ? u[0] + '*' : u[0] + '***' + u[u.length - 1]) + '@' + d;
}
export function maskPhone(p) {
  if (!p) return p;
  return p.slice(0, 4) + '****' + p.slice(-3);
}
export const BRAND_LABEL = { UNI_SMILES: 'Uni-Smiles', UNI_GIFT_STUDIO: 'Uni Gift Studio', SEMUA: 'Semua brand' };
export const KANAL_LABEL = { WEBSITE: 'Website', WHATSAPP: 'WhatsApp', SHOPEE: 'Shopee', TIKTOK_SHOP: 'TikTok Shop' };
export const nomorTiket = (id) => 'TKT-' + String(id).padStart(4, '0');
export const rupiah = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
