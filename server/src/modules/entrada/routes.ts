import { Router } from 'express';
import { z } from 'zod';
import { HttpError, asyncHandler, recusarCampo, validar } from '../../lib/erros';
import { prisma } from '../../lib/prisma';
import { registrar } from '../../lib/registro';
import { confere, embaralhar, problemaNaSenha } from '../../lib/senha';
import { type Pessoa, abrirSessao, fecharSessao } from '../../lib/sessao';
import { comTrava } from '../../lib/trava';
import { EMAIL, SENHA } from '../equipe/pessoa';

/** O que responde para quem ainda não entrou. */
export const publico = Router();
/** O que responde também para quem ainda precisa escolher a própria senha. */
export const minhaConta = Router();

const ENTRADA = z.object({ email: EMAIL, senha: SENHA.min(1, 'Escreva a senha.') });

const paraTela = ({ id, nome, trocarSenha }: Pick<Pessoa, 'id' | 'nome' | 'trocarSenha'>) => ({ id, nome, trocarSenha });

publico.post(
  '/entrar',
  asyncHandler(async (req, res) => {
    const { email, senha } = validar(ENTRADA, req.body);
    // Antes de ler a pessoa: se ela for desligada no meio, esta sessão já nasce vencida.
    const agora = new Date();
    const pessoa = await comTrava(req.ip ?? '', email, async () => {
      const achada = await prisma.usuario.findFirst({ where: { email, ativo: true } });
      const certa = await confere(senha, achada?.senhaHash);
      if (achada && certa) return achada;
      registrar('senha-errada', { pessoa: achada?.id ?? null });
    });
    if (!pessoa) return recusarCampo('senha', 'E-mail ou senha não conferem.', 401);
    await prisma.usuario.update({ where: { id: pessoa.id }, data: { ultimaEntradaEm: agora } });
    registrar('entrou', { pessoa: pessoa.id });
    abrirSessao(res, pessoa, agora);
    res.json(paraTela(pessoa));
  }),
);

publico.post('/sair', (_req, res) => {
  fecharSessao(res);
  res.status(204).end();
});

minhaConta.get('/eu', (req, res) => {
  res.json(paraTela(req.pessoa));
});

minhaConta.put(
  '/eu/senha',
  asyncHandler(async (req, res) => {
    const { senha } = validar(z.object({ senha: SENHA }), req.body);
    const { id, nome, senhaHash: antiga } = req.pessoa;
    const problema = problemaNaSenha(senha, req.pessoa);
    if (problema) recusarCampo('senha', problema);
    if (await confere(senha, antiga)) recusarCampo('senha', 'Escolha uma senha diferente da atual.');
    const senhaHash = await embaralhar(senha);
    // Só troca a senha com que a pessoa entrou: se um colega trocou nesse meio tempo, vale a dele.
    const { count } = await prisma.usuario.updateMany({ where: { id, senhaHash: antiga, ativo: true }, data: { senhaHash, trocarSenha: false } });
    if (!count) throw new HttpError(401, 'Entre para continuar.');
    registrar('senha-trocada', { pessoa: id });
    abrirSessao(res, { id, senhaHash });
    res.json(paraTela({ id, nome, trocarSenha: false }));
  }),
);
