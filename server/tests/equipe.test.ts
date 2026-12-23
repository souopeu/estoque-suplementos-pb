import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { SENHA, type Sistema, ligar } from './servidor';

const INICIAL = 'mandacaru florido';

let banco: Sistema['banco'];
let pedir: Sistema['pedir'];
let entrar: Sistema['entrar'];
let pessoa: Sistema['pessoa'];
let ana: Awaited<ReturnType<Sistema['pessoa']>>;

before(async () => {
  ({ banco, pedir, entrar, pessoa } = await ligar());
  ana = await pessoa('Ana');
});

/** O pedido de quem já entrou; sem dizer quem, é a Ana. */
const como = (metodo: string, rota: string, corpo?: unknown, { cookie } = ana) => pedir(metodo, rota, corpo, { Cookie: cookie });
const eu = (cookie: string) => pedir('GET', '/eu', undefined, { Cookie: cookie });

test('sem entrar, nenhuma rota da equipe responde', async () => {
  const pedidos = [
    pedir('GET', '/equipe'),
    pedir('POST', '/equipe', { nome: 'Golpe', email: 'golpe@exemplo.com', senha: INICIAL }),
    pedir('PUT', `/equipe/${ana.id}/senha`, { senha: INICIAL }),
    pedir('PUT', `/equipe/${ana.id}/ativo`, { ativo: false }),
  ];

  for (const { status, corpo } of await Promise.all(pedidos)) {
    assert.deepEqual([status, corpo], [401, { erro: 'Entre para continuar.' }]);
  }
});

test('a lista traz a equipe em ordem de nome, quem saiu no fim e nenhuma senha', async () => {
  await pessoa('Zeca');
  await pessoa('Ágata');
  const { id } = await pessoa('Abel');
  await banco.usuario.update({ where: { id }, data: { ativo: false } });

  const { status, corpo } = await como('GET', '/equipe');

  assert.equal(status, 200);
  assert.deepEqual(corpo.map((p: { nome: string }) => p.nome), ['Ágata', 'Ana', 'Zeca', 'Abel']);
  assert.deepEqual(Object.keys(corpo[0]).sort(), ['ativo', 'email', 'id', 'nome', 'ultimaEntradaEm']);
});

test('pessoa nova entra com a senha inicial e é obrigada a trocar', async () => {
  const nova = await como('POST', '/equipe', { nome: '  Bia  ', email: ' BIA@exemplo.com ', senha: INICIAL });

  assert.equal(nova.status, 201);
  assert.deepEqual(nova.corpo, { id: nova.corpo.id, nome: 'Bia', email: 'bia@exemplo.com', ativo: true, ultimaEntradaEm: null });
  const entrada = await entrar('bia@exemplo.com', INICIAL);
  assert.deepEqual([entrada.status, entrada.corpo.trocarSenha], [200, true]);
});

test('dados errados dizem qual campo consertar', async () => {
  const casos: [Record<string, unknown>, number, Record<string, string[]>][] = [
    [{ nome: ' ' }, 400, { nome: ['Escreva o nome.'] }],
    [{ email: 'caio' }, 400, { email: ['Escreva o e-mail inteiro, como ana@exemplo.com.'] }],
    [{ senha: 'curta' }, 400, { senha: ['A senha precisa de 8 letras ou mais.'] }],
    [{ senha: 'caio123456' }, 400, { senha: ['Fácil de adivinhar. Junte duas ou três palavras que não lembrem a loja nem a pessoa.'] }],
    [{ email: 'Ana@exemplo.com' }, 409, { email: ['Já existe alguém com esse e-mail.'] }],
  ];

  for (const [errado, status, detalhes] of casos) {
    const resposta = await como('POST', '/equipe', { nome: 'Caio', email: 'caio@exemplo.com', senha: INICIAL, ...errado });
    assert.deepEqual([resposta.status, resposta.corpo.detalhes], [status, detalhes], JSON.stringify(errado));
  }
  assert.equal(await banco.usuario.count({ where: { nome: 'Caio' } }), 0);
});

test('senha trocada por colega derruba as entradas da pessoa, que precisa trocar de novo', async () => {
  const duda = await pessoa('Duda');

  assert.equal((await como('PUT', `/equipe/${duda.id}/senha`, { senha: 'duda2026' })).status, 400);
  assert.equal((await eu(duda.cookie)).status, 200, 'a senha recusada não muda nada');
  assert.equal((await como('PUT', `/equipe/${duda.id}/senha`, { senha: INICIAL })).status, 204);

  assert.equal((await eu(duda.cookie)).status, 401);
  assert.equal((await entrar(duda.email)).status, 401);
  assert.equal((await entrar(duda.email, INICIAL)).corpo.trocarSenha, true);
});

test('desligar derruba a pessoa na hora, e religar não ressuscita as entradas antigas', async () => {
  const edu = await pessoa('Edu');
  const ligado = (ativo: boolean) => como('PUT', `/equipe/${edu.id}/ativo`, { ativo });

  assert.equal((await ligado(false)).status, 204);
  assert.equal((await eu(edu.cookie)).status, 401);
  assert.equal((await entrar(edu.email)).status, 401);

  assert.equal((await ligado(true)).status, 204);
  assert.equal((await eu(edu.cookie)).status, 401);
  assert.equal((await entrar(edu.email, SENHA)).status, 200);
});

test('ninguém desliga a si mesmo', async () => {
  const resposta = await como('PUT', `/equipe/${ana.id}/ativo`, { ativo: false });

  assert.deepEqual([resposta.status, resposta.corpo], [409, { erro: 'Você não pode se desligar. Peça a outra pessoa da equipe.' }]);
  assert.equal((await eu(ana.cookie)).status, 200);
});

test('pessoa que não existe', async () => {
  assert.equal((await como('PUT', '/equipe/999999/senha', { senha: INICIAL })).status, 404);
  assert.equal((await como('PUT', '/equipe/999999/ativo', { ativo: true })).status, 404);
  assert.equal((await como('PUT', '/equipe/abc/ativo', { ativo: true })).status, 400);
});

test('cada mudança na equipe fica no registro, com quem fez e sem dado digitado', async (t) => {
  const linhas = t.mock.method(console, 'info', () => {});

  const { corpo: gil } = await como('POST', '/equipe', { nome: 'Gil', email: 'gil@exemplo.com', senha: INICIAL });
  await como('PUT', `/equipe/${gil.id}/senha`, { senha: 'jangada azul de manha' });
  await como('PUT', `/equipe/${gil.id}/ativo`, { ativo: false });
  await como('PUT', `/equipe/${gil.id}/ativo`, { ativo: true });

  assert.deepEqual(
    linhas.mock.calls.map((c) => JSON.parse(String(c.arguments[0 as never]))),
    ['pessoa-criada', 'senha-trocada-por-colega', 'pessoa-desligada', 'pessoa-religada'].map((evento) => ({ evento, pessoa: gil.id, por: ana.id })),
  );
});
