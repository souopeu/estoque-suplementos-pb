import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { HttpError, recusarCampo, validar } from './lib/erros';
import { prisma } from './lib/prisma';
import { embaralhar } from './lib/senha';
import { PESSOA_NOVA } from './modules/equipe/pessoa';

/*
 * npm run acesso: cria a primeira pessoa da equipe. Serve também de socorro quando ninguém consegue entrar:
 * com um e-mail que já existe, troca a senha e religa a pessoa. A senha não aparece enquanto é digitada.
 */
let escondido = false;
const tela = new Writable({
  write(texto, _codificacao, pronto) {
    if (!escondido) process.stdout.write(texto);
    pronto();
  },
});
const teclado = createInterface({ input: process.stdin, output: tela, terminal: process.stdin.isTTY, historySize: 0 });
const linhas = teclado[Symbol.asyncIterator]();

async function perguntar(pergunta: string, senha = false): Promise<string> {
  teclado.setPrompt(pergunta);
  teclado.prompt();
  escondido = senha;
  const { value } = await linhas.next();
  escondido = false;
  if (senha) process.stdout.write('\n');
  return value ?? '';
}

async function criarAcesso(): Promise<void> {
  const digitado = {
    nome: await perguntar('Nome: '),
    email: await perguntar('E-mail: '),
    senha: await perguntar('Senha: ', true),
  };
  if ((await perguntar('Repita a senha: ', true)) !== digitado.senha) recusarCampo('senha', 'As duas senhas não são iguais.');
  const { nome, email, senha } = validar(PESSOA_NOVA, digitado);
  const dados = { nome, senhaHash: await embaralhar(senha), ativo: true, trocarSenha: false };
  await prisma.usuario.upsert({ where: { email }, create: { email, ...dados }, update: dados });
  console.info(`Pronto. ${nome} já pode entrar com ${email}.`);
}

criarAcesso()
  .catch((erro: unknown) => {
    console.error(erro instanceof HttpError ? Object.values(erro.detalhes ?? {}).flat().join('\n') : erro);
    process.exitCode = 1;
  })
  .finally(() => {
    teclado.close();
    return prisma.$disconnect();
  });
