import type { RequestHandler } from 'express';
import { HttpError } from './erros';

const CABECALHOS = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
};

export const cabecalhos: RequestHandler = (_req, res, next) => {
  res.set(CABECALHOS);
  next();
};

/** Só a própria página grava aqui. Quem conta de onde veio o pedido é o navegador, e outro site não consegue mentir. */
export const recusarOutroSite: RequestHandler = (req, _res, next) => {
  const lugar = req.get('Sec-Fetch-Site');
  const origem = req.get('Origin');
  const daqui = lugar ? ['same-origin', 'none'].includes(lugar) : !origem || origem.replace(/^https?:\/\//, '') === req.get('Host');
  next(daqui || ['GET', 'HEAD'].includes(req.method) ? undefined : new HttpError(403, 'Pedido recusado: veio de outro site.'));
};
