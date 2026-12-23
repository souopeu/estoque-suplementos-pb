import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { before, test } from 'node:test';
import { type Sistema, ligar } from './servidor';

let banco: Sistema['banco'];
let entrar: Sistema['entrar'];
let pessoa: Sistema['pessoa'];
let pedir: Sistema['pedir'];

before(async () => {
  ({ banco, entrar, pessoa, pedir } = await ligar());
});

/** Roda o comando e responde a cada pergunta, na ordem, como quem digita. */
async function rodar(nome: string, email: string, senha: string, repetida = senha) {
  const comando = spawn(process.execPath, ['--import', 'tsx', 'src/acesso.ts'], { timeout: 20_000 });
  let saida = '';
  for (const parte of [comando.stdout, comando.stderr]) parte.on('data', (texto) => (saida += texto));
  comando.stdin.end(`${nome}\n${email}\n${senha}\n${repetida}\n`);
  const [codigo] = await once(comando, 'close');
  return { codigo, saida };
}

test('cria a primeira pessoa, que entra direto com a senha que digitou', async () => {
  const { codigo, saida } = await rodar('Ana', 'Ana@exemplo.com', 'cajueiro no quintal');

  assert.equal(codigo, 0, saida);
  assert.match(saida, /Pronto\. Ana já pode entrar/);
  assert.doesNotMatch(saida, /cajueiro/);
  assert.deepEqual((await entrar('ana@exemplo.com', 'cajueiro no quintal')).corpo.trocarSenha, false);
});

test('serve de socorro: devolve a entrada a quem perdeu a senha ou foi desligado', async () => {
  const bia = await pessoa('Bia');
  await banco.usuario.update({ where: { id: bia.id }, data: { ativo: false } });

  const { codigo, saida } = await rodar('Bia', bia.email, 'jangada azul de manha');

  assert.equal(codigo, 0, saida);
  assert.equal((await entrar(bia.email, 'jangada azul de manha')).status, 200);
  assert.equal((await pedir('GET', '/eu', undefined, { Cookie: bia.cookie })).status, 401);
});

test('recusa senha fácil ou repetida errado, e não grava nada', async () => {
  const [facil, diferente] = await Promise.all([
    rodar('Caio', 'caio@exemplo.com', 'caio123456'),
    rodar('Caio', 'caio@exemplo.com', 'jangada azul de manha', 'jangada azul de noite'),
  ]);

  assert.equal(facil.codigo, 1);
  assert.match(facil.saida, /Fácil de adivinhar/);
  assert.equal(diferente.codigo, 1);
  assert.match(diferente.saida, /As duas senhas não são iguais/);
  assert.equal(await banco.usuario.count({ where: { email: 'caio@exemplo.com' } }), 0);
});
