import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf, logAktivitas } from '../lib/log.js';
import { DEFAULTS, getSettings, clearSettingsCache, validateSetting } from '../lib/settings.js';

// FR-G5: Admin mengubah nilai aturan bisnis.
const r = Router();
r.use(requireAdmin);
r.get('/', ah(async (_req, res) => {
  clearSettingsCache();
  const s = await getSettings();
  const rows = await prisma.pengaturan.findMany();
  const meta = Object.fromEntries(rows.map((x) => [x.kunci, x]));
  res.json({ pengaturan: Object.entries(DEFAULTS).map(([kunci, d]) => ({ kunci, nilai: s[kunci], bawaan: d.nilai, tipe: d.tipe, keterangan: d.keterangan, min: d.min, max: d.max, diperbaruiPada: meta[kunci]?.diperbaruiPada || null })) });
}));
r.put('/:kunci', ah(async (req, res) => {
  const { kunci } = req.params;
  const err = validateSetting(kunci, req.body.nilai);
  if (err) throw bad(err);
  const s = await getSettings();
  const d = DEFAULTS[kunci];
  if (kunci === 'BR-03' && req.body.nilai >= s['BR-05']) throw bad('BR-03 harus lebih kecil dari BR-05');
  if (kunci === 'BR-05' && req.body.nilai <= s['BR-03']) throw bad('BR-05 harus lebih besar dari BR-03');
  if (kunci === 'BR-02' && req.body.nilai >= s['BR-01']) throw bad('BR-02 harus lebih kecil dari BR-01');
  await prisma.pengaturan.upsert({ where: { kunci }, create: { kunci, nilai: req.body.nilai, tipe: d.tipe, keterangan: d.keterangan, diperbaruiOleh: req.user.id }, update: { nilai: req.body.nilai, diperbaruiOleh: req.user.id, diperbaruiPada: new Date() } });
  clearSettingsCache();
  await logAktivitas(actorOf(req), 'mengubah pengaturan', 'Pengaturan', kunci, { sebelum: s[kunci], sesudah: req.body.nilai });
  res.json({ ok: true });
}));
export default r;
