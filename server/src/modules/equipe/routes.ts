import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { HttpError, asyncHandler, idParam, recusarCampo, validar } from '../../lib/erros';
import { prisma } from '../../lib/prisma';
import { registrar } from '../../lib/registro';
import { embaralhar, problemaNaSenha } from '../../lib/senha';
import { PESSOA_NOVA, SENHA } from './pessoa';

export const equipe = Router();

const PARA_TELA = { id: true, nome: true, email: true, ativo: true, ultimaEntradaEm: true } satisfies Prisma.UsuarioSelect;

equipe.get(
  '/',
  asyncHandler(async (_req, res) => {
    const pessoas = await prisma.usuario.findMany({ select: PARA_TELA });
    res.json(pessoas.toSorted((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR')));
  }),
);

equipe.post(
  '/',
  asyncHandler(async (req, res) => {
    const { nome, email, senha } = validar(PESSOA_NOVA, req.body);
    const pessoa = await prisma.usuario
      .create({ data: { nome, email, senhaHash: await embaralhar(senha) }, select: PARA_TELA })
      .catch((erro) => {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') recusarCampo('email', 'Já existe alguém com esse e-mail.', 409);
        throw erro;
      });
    registrar('pessoa-criada', { pessoa: pessoa.id, por: req.pessoa.id });
    res.status(201).json(pessoa);
  }),
);

equipe.put(
  '/:id/senha',
  asyncHandler(async (req, res) => {
    const id = idParam(req);
    const { senha } = validar(z.object({ senha: SENHA }), req.body);
    const problema = problemaNaSenha(senha, await prisma.usuario.findUniqueOrThrow({ where: { id } }));
    if (problema) recusarCampo('senha', problema);
    await prisma.usuario.update({ where: { id }, data: { senhaHash: await embaralhar(senha), trocarSenha: true } });
    registrar('senha-trocada-por-colega', { pessoa: id, por: req.pessoa.id });
    res.status(204).end();
  }),
);

equipe.put(
  '/:id/ativo',
  asyncHandler(async (req, res) => {
    const id = idParam(req);
    const { ativo } = validar(z.object({ ativo: z.boolean() }), req.body);
    if (id === req.pessoa.id && !ativo) throw new HttpError(409, 'Você não pode se desligar. Peça a outra pessoa da equipe.');
    await prisma.usuario.update({ where: { id }, data: { ativo, sessaoDesde: new Date() } });
    registrar(ativo ? 'pessoa-religada' : 'pessoa-desligada', { pessoa: id, por: req.pessoa.id });
    res.status(204).end();
  }),
);
