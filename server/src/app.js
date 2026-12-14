import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attachUser } from './lib/auth.js';
import { HttpError } from './lib/http.js';
import { config } from './config.js';
import auth from './routes/auth.js';
import chat from './routes/chat.js';
import me from './routes/me.js';
import notifikasi from './routes/notifikasi.js';
import tiket from './routes/tiket.js';
import customers from './routes/customers.js';
import lead from './routes/lead.js';
import transaksi from './routes/transaksi.js';
import benefit from './routes/benefit.js';
import kode from './routes/kode.js';
import kb from './routes/kb.js';
import campaign from './routes/campaign.js';
import dashboard from './routes/dashboard.js';
import pengaturan from './routes/pengaturan.js';
import akun from './routes/akun.js';
import log from './routes/log.js';
import jobs from './routes/jobs.js';
import { outbox } from './lib/email.js';
import { requireAdmin } from './lib/auth.js';

export function buatApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); // dibutuhkan Google Sign-In untuk memeriksa origin
    // NFR-03: tolak permintaan lintas origin yang mengubah data.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.path.startsWith('/api')) {
      const origin = req.get('origin');
      if (origin && config.isProd && !origin.startsWith(config.appUrl)) return next(new HttpError(403, 'Origin tidak diizinkan'));
    }
    next();
  });
  app.use(attachUser);
  const api = express.Router();
  api.get('/sehat', (_req, res) => res.json({ ok: true }));
  api.use('/auth', auth);
  api.use('/chat', chat);
  api.use('/me', me);
  api.use('/notifikasi', notifikasi);
  api.use('/tiket', tiket);
  api.use('/customer', customers);
  api.use('/lead', lead);
  api.use('/transaksi', transaksi);
  api.use('/benefit', benefit);
  api.use('/kode', kode);
  api.use('/pengetahuan', kb);
  api.use('/campaign', campaign);
  api.use('/dashboard', dashboard);
  api.use('/pengaturan', pengaturan);
  api.use('/akun', akun);
  api.use('/log', log);
  api.use('/jobs', jobs);
  // Kotak keluar email (mode pengembangan tanpa RESEND_API_KEY).
  api.get('/dev/outbox', requireAdmin, (_req, res) => res.json({ email: outbox.slice(-50).reverse() }));
  api.use((_req, _res, next) => next(new HttpError(404, 'Endpoint tidak ditemukan')));
  app.use('/api', api);

  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.extra || {}) });
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File maksimal 5 MB' });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Format JSON tidak valid' });
    if (err?.code === 'P2002') return res.status(400).json({ error: 'Data sudah ada (duplikat)' });
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
  });
  return app;
}
