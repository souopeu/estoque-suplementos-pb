import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Locator, Page } from 'playwright-core';
import { abrir, abrirComo, cobertura, defeitosEmTodaLargura, percorrerComTab, sistema } from './sistema.ts';

const PROVISORIA = 'mandacaru florido';
const NOVA = 'jangada azul de manha';
const CELULAR = 390;

let ana: Awaited<ReturnType<typeof sistema.pessoa>>;
before(async () => {
  ana = await sistema.pessoa('Ana');
});

const titulo = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const botao = (onde: Page | Locator, name: string) => onde.getByRole('button', { name, exact: true });
const linha = (page: Page, nome: string) => page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(nome, { exact: true }) });
const recado = (page: Page, frase: string) => page.getByRole('status').getByText(frase, { exact: true });
const temFoco = (alvo: Locator) => alvo.evaluate((el) => el === document.activeElement);

async function entrar(page: Page, email: string, senha: string) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.keyboard.press('Enter');
}

test('a lista mostra quem é da equipe, quem é você e quando cada um entrou', async (t) => {
  const [bia, caio] = [await sistema.pessoa('Bia'), await sistema.pessoa('Caio')];
  await sistema.banco.usuario.update({ where: { id: bia.id }, data: { ultimaEntradaEm: new Date('2024-11-21T18:40:00-03:00') } });
  await sistema.banco.usuario.update({ where: { id: caio.id }, data: { ultimaEntradaEm: null } });
  const page = await abrirComo(t, ana, '/equipe');

  const minha = await linha(page, 'Ana').innerText();

  assert.match(minha, /^Ana você\n+ana@exemplo\.com, entrou hoje, \d\d:\d\d\n+Trocar senha$/);
  assert.match(await linha(page, 'Bia').innerText(), /^Bia\n+bia@exemplo\.com, entrou 21\/11\/2024, 18:40\n+Trocar senha\n+Desligar$/);
  assert.match(await linha(page, 'Caio').innerText(), /^Caio\n+caio@exemplo\.com, ainda não entrou\n/);
});

test('pessoa nova: cria no computador, e ela entra no celular dela', async (t) => {
  const page = await abrirComo(t, ana, '/equipe');
  await botao(page, 'Nova pessoa').click();
  const janela = page.getByRole('dialog', { name: 'Nova pessoa' });
  const [nome, email, senha] = [janela.getByLabel('Nome'), janela.getByLabel('E-mail'), janela.getByLabel('Senha inicial, com 8 letras ou mais')];
  assert.ok(await temFoco(nome));

  await nome.fill('Davi');
  await email.fill('ana@exemplo.com');
  await senha.fill('davi1234');
  await page.keyboard.press('Enter');
  await janela.getByText('Fácil de adivinhar.').waitFor();
  assert.ok(await temFoco(senha), 'o cursor não foi para o campo errado');
  await senha.fill(PROVISORIA);
  await page.keyboard.press('Enter');
  await janela.getByText('Já existe alguém com esse e-mail.').waitFor();
  await email.fill('davi@exemplo.com');
  await page.keyboard.press('Enter');

  await recado(page, 'Davi já pode entrar. No primeiro acesso, escolhe a própria senha.').waitFor();
  assert.ok(await janela.isHidden());
  await linha(page, 'Davi').getByText('ainda não entrou').waitFor();

  const celular = await abrir(t, '/', CELULAR);
  await entrar(celular, 'davi@exemplo.com', PROVISORIA);
  await titulo(celular, 'Escolha a sua senha').waitFor();
});

test('trocar a senha de um colega tira ele da conta, em todo aparelho', async (t) => {
  const edu = await sistema.pessoa('Edu');
  const [page, dele] = [await abrirComo(t, ana, '/equipe'), await abrirComo(t, edu, '/equipe', CELULAR)];
  await titulo(dele, 'Equipe').waitFor();
  const abrirSenha = botao(linha(page, 'Edu'), 'Trocar senha de Edu');
  const campo = page.getByLabel('Nova senha para Edu, com 8 letras ou mais');

  await abrirSenha.click();
  assert.ok(await temFoco(campo));
  await botao(page, 'Desistir').click();
  assert.equal(await campo.count(), 0);
  assert.ok(await temFoco(abrirSenha), 'o foco não voltou para o botão que abriu');

  await abrirSenha.click();
  await campo.fill('curta');
  await page.keyboard.press('Enter');
  await page.getByText('A senha precisa de 8 letras ou mais.').waitFor();
  await campo.fill(PROVISORIA);
  await botao(page, 'Gravar').click();

  await recado(page, 'Senha de Edu trocada. Os aparelhos onde Edu estava saem da conta.').waitFor();
  assert.equal(await campo.count(), 0);
  await botao(dele, 'Nova pessoa').click();
  await botao(dele, 'Gravar').click();
  await dele.getByText('Entre de novo para continuar.').waitFor();
  await entrar(dele, edu.email, PROVISORIA);
  await titulo(dele, 'Escolha a sua senha').waitFor();
});

test('trocar a própria senha pede duas vezes, tira os outros aparelhos e mantém este', async (t) => {
  const fabi = await sistema.pessoa('Fabi');
  const page = await abrirComo(t, fabi, '/equipe');
  await botao(linha(page, 'Fabi'), 'Trocar senha de Fabi').click();
  await page.getByLabel('Nova senha, com 8 letras ou mais').fill(NOVA);
  await page.getByLabel('Repita a nova senha').fill(NOVA);
  await botao(page, 'Gravar').click();

  await recado(page, 'Sua senha foi trocada. Os outros aparelhos onde você estava saem da conta.').waitFor();
  await page.reload();
  await titulo(page, 'Equipe').waitFor();
  const outro = await abrirComo(t, fabi, '/equipe', CELULAR);
  await titulo(outro, 'Entrar').waitFor();
  await entrar(outro, fabi.email, NOVA);
  await titulo(outro, 'Equipe').waitFor();
});

test('desligar tira a pessoa na hora, e dá para religar no mesmo lugar', async (t) => {
  const gil = await sistema.pessoa('Gil');
  const [page, dele] = [await abrirComo(t, ana, '/equipe'), await abrirComo(t, gil, '/equipe', CELULAR)];
  await titulo(dele, 'Equipe').waitFor();
  assert.equal(await botao(linha(page, 'Ana'), 'Desligar Ana').count(), 0, 'ninguém desliga a si mesmo');
  const nomes = () => page.getByRole('main').getByRole('listitem').locator('b').allInnerTexts();
  const antes = await nomes();

  await botao(linha(page, 'Gil'), 'Desligar Gil').click();
  await recado(page, 'Gil não entra mais, em nenhum aparelho. O que lançou continua no nome de Gil.').waitFor();

  assert.deepEqual(await nomes(), antes, 'a linha mudou de lugar embaixo do dedo');
  assert.ok(await linha(page, 'Gil').getByText('fora da equipe').isVisible());
  assert.equal(await botao(linha(page, 'Gil'), 'Trocar senha de Gil').count(), 0);
  assert.ok(await temFoco(botao(linha(page, 'Gil'), 'Religar Gil')), 'o foco se perdeu');
  await botao(dele, 'Nova pessoa').click();
  await botao(dele, 'Gravar').click();
  await titulo(dele, 'Entrar').waitFor();

  await botao(linha(page, 'Gil'), 'Religar Gil').click();
  await recado(page, 'Gil pode entrar de novo, com a mesma senha.').waitFor();
  assert.equal(await linha(page, 'Gil').getByText('fora da equipe').count(), 0);
});

test('no celular, a equipe fica dentro de Mais, e o botão voltar funciona', async (t) => {
  const page = await abrirComo(t, ana, '/', CELULAR);
  const barra = page.getByRole('navigation', { name: 'Menu do celular' });
  let carregou = 0;
  page.on('load', () => carregou++);
  await barra.getByRole('link', { name: 'Mais' }).click();
  await titulo(page, 'Mais').waitFor();
  assert.ok(await temFoco(page.getByRole('main')), 'o foco ficou no link da tela anterior');

  await page.getByRole('link', { name: 'Abrir Equipe' }).click();
  await titulo(page, 'Equipe').waitFor();
  assert.deepEqual(await barra.locator('[aria-current="page"]').allInnerTexts(), ['Mais']);

  await page.goBack();
  await titulo(page, 'Mais').waitFor();
  await barra.getByRole('link', { name: 'Vender' }).click();
  await page.getByText('Esta tela ainda não ficou pronta.').waitFor();
  assert.equal(carregou, 0, 'trocar de tela carregou tudo de novo');
});

test('sem resposta do servidor, a lista avisa e tenta de novo', async (t) => {
  const page = await abrirComo(t, ana, '/mais');
  await titulo(page, 'Mais').waitFor();
  await page.route('**/api/equipe', (rota) => rota.abort());
  await page.getByRole('link', { name: 'Abrir Equipe' }).click();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.getByRole('listitem').count(), 0);

  await page.unroute('**/api/equipe');
  await botao(page, 'Tentar de novo').click();

  await linha(page, 'Ana').waitFor();
  assert.equal(await page.getByRole('alert').count(), 0);
});

test('se não gravar, diz e guarda o que foi digitado, mesmo com a janela já fechada', async (t) => {
  const page = await abrirComo(t, ana, '/equipe');
  await linha(page, 'Ana').waitFor();
  await page.route('**/api/equipe', (rota) => setTimeout(() => void rota.abort(), 300));
  const janela = page.getByRole('dialog', { name: 'Nova pessoa' });
  await botao(page, 'Nova pessoa').click();
  await janela.getByLabel('Nome').fill('Hugo');
  await botao(janela, 'Gravar').click();
  await janela.getByRole('alert').waitFor();
  assert.equal(await janela.getByRole('alert').innerText(), 'O servidor não respondeu. Confira a internet e tente de novo.');
  assert.equal(await janela.getByLabel('Nome').inputValue(), 'Hugo');

  await botao(janela, 'Gravar').click();
  await page.keyboard.press('Escape');
  await recado(page, 'Não gravou. O servidor não respondeu. Confira a internet e tente de novo.').waitFor();

  const hugo = await sistema.pessoa('Hugo');
  await page.unroute('**/api/equipe');
  await page.reload();
  await page.route(`**/api/equipe/${hugo.id}/ativo`, (rota) => rota.abort());
  await botao(linha(page, 'Hugo'), 'Desligar Hugo').click();
  await linha(page, 'Hugo').getByRole('alert').waitFor();
  assert.ok(await botao(linha(page, 'Hugo'), 'Desligar Hugo').isVisible());
});

test('nada corta nem encosta, com nomes compridos e tudo aberto', async (t) => {
  await sistema.banco.usuario.create({ data: { nome: 'Maria Aparecida dos Santos Albuquerque', email: 'suplementosnaturaisparaiba@exemplo.com', senhaHash: '-', ativo: true } });
  await sistema.banco.usuario.create({ data: { nome: 'Zé', email: 'ze@exemplo.com', senhaHash: '-', ativo: false } });
  const page = await abrirComo(t, ana, '/equipe');
  await page.addStyleTag({ content: ':root { --familia-texto: Verdana, sans-serif }' });
  await botao(linha(page, 'Ana'), 'Trocar senha de Ana').click();
  const outra = 'Maria Aparecida dos Santos Albuquerque';
  await botao(linha(page, outra), `Trocar senha de ${outra}`).click();
  await botao(linha(page, outra), 'Gravar').click();
  await page.getByText('A senha precisa de 8 letras ou mais.').waitFor();

  assert.deepEqual(await percorrerComTab(page), { semFoco: [], semContorno: [] });
  assert.deepEqual(await defeitosEmTodaLargura(page), []);

  await botao(page, 'Nova pessoa').click();
  await botao(page.getByRole('dialog'), 'Gravar').click();
  await page.getByText('Escreva o nome.').waitFor();
  assert.deepEqual(await defeitosEmTodaLargura(page), []);

  const celular = await abrirComo(t, ana, '/mais', CELULAR);
  await titulo(celular, 'Mais').waitFor();
  assert.deepEqual(await defeitosEmTodaLargura(celular), []);
  assert.deepEqual(await percorrerComTab(celular), { semFoco: [], semContorno: [] });
});

test('os testes acima rodam 80% do código da equipe', () => {
  const arquivos = globSync('src/telas/{equipe,nova-pessoa,mais}.tsx', { cwd: fileURLToPath(new URL('..', import.meta.url)) });
  assert.equal(arquivos.length, 3);
  assert.deepEqual(arquivos.map((arquivo) => [arquivo, Math.floor(cobertura(arquivo))] as const).filter(([, parte]) => parte < 80), []);
});
