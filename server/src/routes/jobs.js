import { Router } from 'express';
import { prisma } from '../db.js';
import { ah, bad } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { actorOf } from '../lib/log.js';
import { JOBS, jalankan } from '../jobs/index.js';

const r = Router();
r.use(requireAdmin);
r.get('/', ah(async (_req, res) => res.json({ jobs: await prisma.jobRun.findMany() })));
r.post('/:nama', ah(async (req, res) => {
  if (!JOBS[req.params.nama]) throw bad('Job tidak dikenal');
  res.json({ hasil: await jalankan(req.params.nama, actorOf(req)) });
}));
export default r;
