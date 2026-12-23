import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Usuario } from '@prisma/client';
import type { CookieOptions, RequestHandler, Response } from 'express';
import { HttpError, asyncHandler } from './erros';
import { prisma } from './prisma';

/** Quem está usando o sistema neste pedido. A senha embaralhada nunca sai do servidor. */
export type Pessoa = Pick<Usuario, 'id' | 'nome' | 'email' | 'senhaHash' | 'trocarSenha'>;

declare global {
  namespace Express {
    interface Request {
      pessoa: Pessoa;
    }
  }
}

const COOKIE = '__Host-sessao';
const OPCOES: CookieOptions = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' };
const DOZE_HORAS = 12 * 60 * 60 * 1000;
const FORMATO = new RegExp(`(?:^|; )${COOKIE}=(\\d{1,9})\\.(\\d{13})\\.([\\w-]{43})(?:;|$)`);

const SEGREDO = process.env.SEGREDO_SESSAO ?? '';
if (SEGREDO.length < 32 || new Set(SEGREDO).size < 10) {
  throw new Error(`SEGREDO_SESSAO ausente ou fraco. Crie um com: node -p 'crypto.randomBytes(32).toString("hex")'`);
}

// A senha embaralhada entra na assinatura: trocar a senha já derruba todas as sessões da pessoa.
const assinar = (id: number, desde: number, senhaHash: string) =>
  createHmac('sha256', SEGREDO).update(`${id}.${desde}.${senhaHash}`).digest('base64url');

export function abrirSessao(res: Response, { id, senhaHash }: Pick<Pessoa, 'id' | 'senhaHash'>, agora = new Date()): void {
  const desde = agora.getTime();
  res.cookie(COOKIE, `${id}.${desde}.${assinar(id, desde, senhaHash)}`, { ...OPCOES, maxAge: DOZE_HORAS });
}

export function fecharSessao(res: Response): void {
  res.clearCookie(COOKIE, OPCOES);
}

async function quemEntrou(cookies = ''): Promise<Pessoa | undefined> {
  const partes = FORMATO.exec(cookies);
  if (!partes) return;
  const [id, desde] = [Number(partes[1]), Number(partes[2])];
  if (Date.now() - desde >= DOZE_HORAS) return;
  const pessoa = await prisma.usuario.findFirst({ where: { id, ativo: true, sessaoDesde: { lte: new Date(desde) } } });
  if (!pessoa || !timingSafeEqual(Buffer.from(partes[3]), Buffer.from(assinar(id, desde, pessoa.senhaHash)))) return;
  return pessoa;
}

export const exigirEntrada = asyncHandler(async (req, _res, next) => {
  const pessoa = await quemEntrou(req.headers.cookie);
  if (!pessoa) throw new HttpError(401, 'Entre para continuar.');
  req.pessoa = pessoa;
  next();
});

/** Quem recebeu a senha de outra pessoa escolhe a própria antes de fazer qualquer coisa. */
export const exigirSenhaPropria: RequestHandler = (req, _res, next) => {
  next(req.pessoa.trocarSenha ? new HttpError(403, 'Escolha a sua senha para continuar.') : undefined);
};
