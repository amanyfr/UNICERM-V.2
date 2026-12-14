// Error yang aman ditampilkan ke pengguna + pembungkus handler async.
export class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}
export const bad = (msg, extra) => new HttpError(400, msg, extra);
export const notFound = (msg = 'Data tidak ditemukan') => new HttpError(404, msg);
export const forbidden = (msg = 'Akses ditolak') => new HttpError(403, msg);
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const int = (v) => { const n = Number.parseInt(v, 10); if (Number.isNaN(n)) throw bad('ID tidak valid'); return n; };
