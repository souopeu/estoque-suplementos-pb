import { Router } from 'express';

export const publico = Router();

publico.get('/saude', (_req, res) => {
  res.json({ ok: true });
});
