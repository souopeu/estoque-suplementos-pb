import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { type TestContext, before, test } from 'node:test';
import { setTimeout as pausa } from 'node:timers/promises';
import { promisify } from 'node:util';
import { embaralhar, problemaNaSenha } from '../src/lib/senha';
import { SENHA, type Sistema, ligar } from './servidor';

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

let banco: Sistema['banco'];
let site: Sistema['site'];
let pedir: Sistema['pedir'];
let entrar: Sistema['entrar'];
let pessoa: Sistema['pessoa'];

before(async () => {
  ({ banco, site, pedir, entrar, pessoa } = await ligar());
});

const eu = (cookie: string) => pedir('GET', '/eu', undefined, { Cookie: cookie });
const quantos = (respostas: { status: number }[], status: number) => respostas.filter((r) => r.status === status).length;
/** Em grupos de 8, que é o máximo que o servidor confere ao mesmo tempo. */
async function tentarVarias<T>(quantas: number, tentar: (i: number) => Promise<T>): Promise<T[]> {
  const respostas: T[] = [];
  for (let i = 0; i < quantas; i += 8) {
    respostas.push(...(await Promise.all(Array.from({ length: Math.min(8, quantas - i) }, (_, j) => tentar(i + j)))));
  }
  return respostas;
}
const relogio = (t: TestContext) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  return t.mock.timers;
};

test('entra com e-mail e senha, e a página não consegue ler a sessão', async () => {
  const { id } = await pessoa('Ana');

  const resposta = await entrar(' ANA@Exemplo.com ');

  assert.equal(resposta.status, 200);
  assert.deepEqual(resposta.corpo, { id, nome: 'Ana', trocarSenha: false });
  assert.match(
    resposta.cabecalhos.get('set-cookie')!,
    /^__Host-sessao=[\w.-]+; Max-Age=43200; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Strict$/,
  );
  assert.deepEqual((await eu(resposta.cookie)).corpo, { id, nome: 'Ana', trocarSenha: false });
  const { ultimaEntradaEm } = await banco.usuario.findUniqueOrThrow({ where: { id } });
  assert.ok(Date.now() - ultimaEntradaEm!.getTime() < MINUTO);
});

test('senha errada, e-mail desconhecido e pessoa desligada recebem a mesma resposta', async () => {
  const { email } = await pessoa('Beto');
  const desligada = await pessoa('Bruna');
  await banco.usuario.update({ where: { id: desligada.id }, data: { ativo: false } });

  const respostas = await Promise.all(
    [[email, 'outra senha'], ['ninguem@exemplo.com', SENHA], [desligada.email, SENHA]].map(([quem, senha]) => entrar(quem, senha, '10.0.0.3')),
  );

  for (const { status, corpo, cookie } of respostas) {
    assert.deepEqual({ status, corpo, cookie }, { status: 401, corpo: { erro: 'Dados inválidos', detalhes: { senha: ['E-mail ou senha não conferem.'] } }, cookie: '' });
  }
});

test('o tempo da resposta não conta quem é da equipe', async () => {
  const { email } = await pessoa('Breno');
  const demora = async (quem: string, aparelho: string) => {
    const comeco = performance.now();
    await entrar(quem, 'outra senha', aparelho);
    return performance.now() - comeco;
  };

  // Uma de cada, em turnos: se o computador ficar lento no meio, fica para as duas.
  const [daEquipe, desconhecida]: number[][] = [[], []];
  for (const aparelho of ['10.0.1.1', '10.0.1.2', '10.0.1.3']) {
    daEquipe.push(await demora(email, aparelho));
    desconhecida.push(await demora('ninguem2@exemplo.com', aparelho));
  }

  assert.ok(Math.min(...desconhecida) > Math.min(...daEquipe) / 2);
});

test('10 erros travam a entrada por 10 minutos, mesmo com a senha certa', async (t) => {
  const { email } = await pessoa('Caio');
  const tentar = (senha = SENHA) => entrar(email, senha, '10.0.4.1');
  const tempo = relogio(t);

  // Várias ao mesmo tempo: contar só depois de conferir a senha deixaria passar 16.
  const respostas = await tentarVarias(16, () => tentar('outra senha'));

  assert.equal(quantos(respostas, 401), 10);
  assert.equal(quantos(respostas, 429), 6);
  const travada = await tentar();
  assert.deepEqual([travada.status, travada.corpo], [429, { erro: 'Muitas tentativas. Espere 10 minutos e tente de novo.' }]);
  assert.equal((await entrar(email, SENHA, '10.0.4.2')).status, 200, 'outro aparelho ainda entra');
  tempo.tick(10 * MINUTO - 1);
  assert.equal((await tentar()).status, 429);
  tempo.tick(2);
  assert.equal((await tentar()).status, 200);
});

test('acertar a senha zera a conta de erros', async () => {
  const { email } = await pessoa('Cida');
  const tentar = (senha = SENHA) => entrar(email, senha, '10.0.4.3');
  const errar = () => tentarVarias(9, () => tentar('outra senha'));

  await errar();
  assert.equal((await tentar()).status, 200);
  await errar();
  assert.equal((await tentar()).status, 200);
});

test('30 erros travam o e-mail em todos os aparelhos', async () => {
  const { email } = await pessoa('Davi');

  const respostas = await tentarVarias(35, (i) => entrar(email, 'outra senha', `10.0.2.${i}`));

  assert.equal(quantos(respostas, 401), 30);
  assert.equal((await entrar(email, SENHA, '10.0.2.99')).status, 429);
});

test('30 erros travam o aparelho, com qualquer e-mail', async () => {
  const { email } = await pessoa('Dora');

  const respostas = await tentarVarias(35, (i) => entrar(`p${i}@exemplo.com`, 'outra senha', '10.0.3.1'));

  assert.equal(quantos(respostas, 401), 30);
  assert.equal((await entrar(email, SENHA, '10.0.3.1')).status, 429);
  assert.equal((await entrar(email, SENHA, '10.0.3.2')).status, 200);
});

test('senha em branco é só um esquecimento, e não conta como erro', async () => {
  const { email } = await pessoa('Dudu');

  for (const { status, corpo } of await tentarVarias(12, () => entrar(email, '', '10.0.4.4'))) {
    assert.deepEqual([status, corpo.detalhes], [400, { senha: ['Escreva a senha.'] }]);
  }
  assert.equal((await entrar(email, SENHA, '10.0.4.4')).status, 200);
});

test('sessão ausente, mexida, inventada ou com mais de 12 horas não vale', async (t) => {
  // As duas têm a mesma senha guardada, e a da Bia já valia antes: só a assinatura separa uma da outra.
  const bia = await pessoa('Enzo');
  const ana = await pessoa('Eva');
  const [, id, desde, assinatura] = /=(\d+)\.(\d+)\.(.+)$/.exec(ana.cookie)!;
  const falsas = [
    '',
    '__Host-sessao=',
    `__Host-sessao=${id}`,
    `__Host-sessao=${bia.id}.${desde}.${assinatura}`,
    `__Host-sessao=${id}.${Number(desde) + 1}.${assinatura}`,
    `__Host-sessao=${id}.${desde}.${'A'.repeat(43)}`,
    `__Host-sessao=99999999999999999999.${desde}.${assinatura}`,
    `sessao=${id}.${desde}.${assinatura}`,
  ];

  for (const cookie of falsas) assert.equal((await eu(cookie)).status, 401, cookie);
  assert.equal((await eu(`outro=1; ${ana.cookie}; mais=2`)).status, 200);

  const tempo = relogio(t);
  tempo.tick(12 * HORA - MINUTO);
  assert.equal((await eu(ana.cookie)).status, 200);
  tempo.tick(MINUTO);
  assert.equal((await eu(ana.cookie)).status, 401);
});

test('sair apaga a sessão do aparelho', async () => {
  const resposta = await pedir('POST', '/sair');

  assert.equal(resposta.status, 204);
  assert.match(resposta.cabecalhos.get('set-cookie')!, /^__Host-sessao=; Path=\/; Expires=Thu, 01 Jan 1970 .*Secure/);
});

test('trocar a própria senha derruba os outros aparelhos e mantém este', async () => {
  const { email, cookie } = await pessoa('Fabi');
  const celular = await entrar(email, SENHA, '10.0.0.5');
  assert.equal((await eu(celular.cookie)).status, 200);

  const troca = await pedir('PUT', '/eu/senha', { senha: 'jangada azul de manha' }, { Cookie: cookie });

  assert.equal(troca.status, 200);
  assert.equal((await eu(troca.cookie)).status, 200);
  assert.equal((await eu(celular.cookie)).status, 401);
  assert.equal((await eu(cookie)).status, 401);
  assert.equal((await entrar(email)).status, 401);
  assert.equal((await entrar(email, 'jangada azul de manha')).status, 200);
});

test('trocar a própria senha não desfaz a troca que um colega fez no mesmo instante', async () => {
  const { id, email, cookie } = await pessoa('Fred');
  const naFila = async () => {
    const [{ quantas }] = await banco.$queryRaw<[{ quantas: number }]>`
      SELECT count(*)::int AS quantas FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    return quantas > 0;
  };
  let propria!: ReturnType<typeof pedir>;

  // O colega segura a pessoa no banco. A troca dela já conferiu a senha antiga e espera a vez de gravar.
  await banco.$transaction(
    async (colega) => {
      await colega.$queryRaw`SELECT id FROM "Usuario" WHERE id = ${id} FOR UPDATE`;
      propria = pedir('PUT', '/eu/senha', { senha: 'jangada azul de manha' }, { Cookie: cookie });
      for (let i = 0; i < 1000 && !(await naFila()); i++) await pausa(10);
      await colega.usuario.update({ where: { id }, data: { senhaHash: await embaralhar('farinha com rapadura'), trocarSenha: true } });
    },
    { maxWait: 30_000, timeout: 30_000 },
  );

  const recusada = await propria;
  assert.deepEqual([recusada.status, recusada.cookie], [401, '']);
  assert.equal((await entrar(email, 'farinha com rapadura')).corpo.trocarSenha, true);
});

test('quem recebeu a senha de outra pessoa só consegue trocá-la', async () => {
  const { id, cookie } = await pessoa('Gabi');
  await banco.usuario.update({ where: { id }, data: { trocarSenha: true } });
  const trocar = (senha: string) => pedir('PUT', '/eu/senha', { senha }, { Cookie: cookie });

  assert.deepEqual((await eu(cookie)).corpo, { id, nome: 'Gabi', trocarSenha: true });
  assert.equal((await pedir('GET', '/equipe', undefined, { Cookie: cookie })).status, 403);
  const mesma = await trocar(SENHA);
  assert.deepEqual([mesma.status, mesma.corpo.detalhes], [400, { senha: ['Escolha uma senha diferente da atual.'] }]);

  const troca = await trocar('jangada azul de manha');
  assert.deepEqual(troca.corpo, { id, nome: 'Gabi', trocarSenha: false });
  assert.equal((await pedir('GET', '/equipe', undefined, { Cookie: troca.cookie })).status, 200);
});

test('senha curta ou fácil de adivinhar é recusada', () => {
  const maria = { nome: 'Maria Souza', email: 'mariasouza@exemplo.com' };
  const curta = 'A senha precisa de 8 letras ou mais.';
  const facil = 'Fácil de adivinhar. Junte duas ou três palavras que não lembrem a loja nem a pessoa.';
  const casos: [string, string | undefined][] = [
    ['', curta],
    ['caju123', curta],
    ['12345678', facil],
    ['25121987', facil],
    ['aaaaaaaaaa', facil],
    ['abcdefghij', facil],
    ['qwertyuiop', facil],
    ['senha123', facil],
    ['Senha@2026', facil],
    ['Suplementos2026', facil],
    ['naturaispb', facil],
    ['Flamengo10', facil],
    ['Maria.Souza1990', facil],
    ['deusefiel', facil],
    ['eduardo1', facil],
    ['Gabriel1', facil],
    ['davi2018', facil],
    ['jangada azul', undefined],
    ['CajuVerde77', undefined],
    ['casa amarela', undefined],
    ['huzkip-nyfwi3-gypmyh', undefined],
    ['coração de manacá', undefined],
  ];

  for (const [senha, problema] of casos) assert.equal(problemaNaSenha(senha, maria), problema, senha);
});

test('a mesma senha vale com o acento digitado de outro jeito', async () => {
  const { email } = await pessoa('Hugo', 'coração de manacá'.normalize('NFC'));

  assert.equal((await entrar(email, 'coração de manacá'.normalize('NFD'))).status, 200);
});

test('gravação vinda de outro site é recusada', async () => {
  const casos: [Record<string, string>, number][] = [
    [{}, 204],
    [{ 'Sec-Fetch-Site': 'same-origin', Origin: site }, 204],
    [{ 'Sec-Fetch-Site': 'cross-site', Origin: 'https://golpe.example' }, 403],
    [{ 'Sec-Fetch-Site': 'same-site' }, 403],
    [{ Origin: site }, 204],
    [{ Origin: 'https://golpe.example' }, 403],
    [{ Origin: 'null' }, 403],
  ];

  for (const [cabecalhos, status] of casos) {
    assert.equal((await pedir('POST', '/sair', undefined, cabecalhos)).status, status, JSON.stringify(cabecalhos));
  }
  assert.equal((await pedir('GET', '/saude', undefined, { 'Sec-Fetch-Site': 'cross-site' })).status, 200);
});

test('toda resposta leva os cabeçalhos de segurança e nenhuma fica guardada no aparelho', async () => {
  const { cabecalhos } = await pedir('GET', '/eu');

  assert.equal(cabecalhos.get('cache-control'), 'no-store');
  assert.equal(cabecalhos.get('x-content-type-options'), 'nosniff');
  assert.equal(cabecalhos.get('x-powered-by'), null);
  assert.match(cabecalhos.get('strict-transport-security')!, /max-age=\d{8}/);
  const regras = cabecalhos.get('content-security-policy')!;
  for (const regra of ["default-src 'self'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'"]) {
    assert.ok(regras.includes(regra), regra);
  }
  assert.doesNotMatch(regras, /unsafe|\*/);
});

test('o registro conta quem entrou e quem errou, sem guardar o que foi digitado', async (t) => {
  const { id, email } = await pessoa('Iara');
  const linhas = t.mock.method(console, 'info', () => {});

  await entrar(email, 'outra senha');
  await entrar('ninguem3@exemplo.com', 'outra senha');
  await entrar(email);

  assert.deepEqual(
    linhas.mock.calls.map((c) => JSON.parse(String(c.arguments[0 as never]))),
    [{ evento: 'senha-errada', pessoa: id }, { evento: 'senha-errada', pessoa: null }, { evento: 'entrou', pessoa: id }],
  );
});

test('o servidor não liga sem um segredo forte', async () => {
  const ligarCom = (SEGREDO_SESSAO: string) =>
    promisify(execFile)(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
      env: { ...process.env, SEGREDO_SESSAO, PORT: '0' },
      timeout: 20_000,
    });

  await Promise.all(
    ['', 'troque-este-segredo-de-exemplo', 'x'.repeat(64)].map((segredo) => assert.rejects(ligarCom(segredo), /SEGREDO_SESSAO ausente ou fraco/)),
  );
});
