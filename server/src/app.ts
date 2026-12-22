import fs from 'fs';
import path from 'path';
import { Prisma } from '@prisma/client';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { HttpError } from './lib/erros';

interface ModuloRotas {
  publico?: Router;
}

// Cada pasta de src/modules com um routes.ts entra sozinha.
function carregarModulos(): ModuloRotas[] {
  const dirModulos = path.join(__dirname, 'modules');
  return fs
    .readdirSync(dirModulos)
    .sort()
    .map((nome) => require(path.join(dirModulos, nome, 'routes')) as ModuloRotas);
}

export function tratarErro(e: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (e instanceof HttpError) {
    res.status(e.status).json({ erro: e.message, detalhes: e.detalhes });
    return;
  }
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') {
      res.status(409).json({ erro: 'Registro duplicado' });
      return;
    }
    if (e.code === 'P2025') {
      res.status(404).json({ erro: 'Registro não encontrado' });
      return;
    }
  }
  if ((e as { type?: string })?.type === 'entity.parse.failed') {
    res.status(400).json({ erro: 'JSON inválido' });
    return;
  }
  if ((e as { type?: string })?.type === 'entity.too.large') {
    res.status(413).json({ erro: 'Corpo da requisição grande demais' });
    return;
  }
  console.error(`Erro em ${req.method} ${req.originalUrl}:`, e);
  res.status(500).json({ erro: 'Erro interno' });
}

export function criarApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  for (const { publico } of carregarModulos()) {
    if (publico) app.use('/api', publico);
  }

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada' });
  });
  app.use(tratarErro);

  return app;
}
