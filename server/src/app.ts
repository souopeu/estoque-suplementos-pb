import { Prisma } from '@prisma/client';
import express, { type NextFunction, type Request, type Response } from 'express';
import { HttpError } from './lib/erros';
import { cabecalhos, recusarOutroSite } from './lib/protecao';
import { exigirEntrada, exigirSenhaPropria } from './lib/sessao';
import { publico as entrada, minhaConta } from './modules/entrada/routes';
import { equipe } from './modules/equipe/routes';
import { publico as saude } from './modules/saude/routes';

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
  res.status(500).json({ erro: 'Algo falhou no sistema. Espere um pouco e tente de novo.' });
}

export function criarApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cabecalhos, recusarOutroSite, express.json({ limit: '1mb' }));

  // Sem entrar, só isto responde.
  app.use('/api', saude, entrada);
  app.use('/api', exigirEntrada, minhaConta, exigirSenhaPropria);

  // Módulo novo entra daqui para baixo, e já nasce fechado para quem não entrou.
  app.use('/api/equipe', equipe);

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada' });
  });
  app.use(tratarErro);

  return app;
}
