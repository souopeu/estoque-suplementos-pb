import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Locator, Page, Route } from 'playwright-core';
import { SENHA } from '../../server/tests/servidor.ts';
import { abrir, abrirComo, cobertura, defeitosEmTodaLargura, percorrerComTab, sistema } from './sistema.ts';

const NOVA = 'jangada azul de manha';
const CELULAR = 390;
const LETRA_LARGA = { content: ':root { --familia-texto: Verdana, sans-serif }' };

const titulo = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const botao = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** O nome de quem está usando, no menu. */
const quem = (page: Page, nome: string) => page.getByRole('banner').getByText(nome, { exact: true });
const temFoco = (alvo: Locator) => alvo.evaluate((el) => el === document.activeElement);

async function entrar(page: Page, email: string, senha = SENHA) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.keyboard.press('Enter');
}

/** Confere de novo quem está usando, com a resposta presa no caminho, como numa internet lenta. Devolve quem a solta. */
function conferenciaPresa(page: Page) {
  return new Promise<() => Promise<void>>((ok, falhou) => {
    const prender = async (rota: Route) => {
      const response = await rota.fetch();
      ok(async () => {
        const chegou = page.waitForResponse('**/api/eu');
        await rota.fulfill({ response });
        await chegou;
        await page.evaluate(() => new Promise((reagiu) => setTimeout(reagiu, 50)));
      });
    };
    page
      .route('**/api/eu', prender, { times: 1 })
      .then(() => page.evaluate(() => window.dispatchEvent(new Event('focus'))))
      .catch(falhou);
  });
}

test('sem entrar, qualquer endereço mostra só o nome e a logo da loja', async (t) => {
  await sistema.pessoa('Abel');
  for (const endereco of ['/', '/equipe', '/nao-existe']) {
    const page = await abrir(t, endereco);
    await titulo(page, 'Entrar').waitFor();
    assert.ok(await page.getByRole('img', { name: 'Suplementos Naturais PB' }).isVisible());
    assert.deepEqual((await page.locator('body').innerText()).split('\n').filter(Boolean), [
      'Entrar',
      'E-mail',
      'Senha',
      'Entrar',
      'Esqueceu a senha? Outra pessoa da equipe troca para você na tela Equipe.',
    ]);
  }
});

test('entra só com o teclado, cai na tela que pediu e continua dentro ao recarregar', async (t) => {
  const { email } = await sistema.pessoa('Ana');
  const page = await abrir(t, '/equipe');
  await titulo(page, 'Entrar').waitFor();

  await page.keyboard.type(email);
  await page.keyboard.press('Tab');
  await page.keyboard.type(SENHA);
  await page.keyboard.press('Enter');

  await titulo(page, 'Equipe').waitFor();
  assert.ok(await quem(page, 'Ana').isVisible());
  assert.equal(await page.title(), 'Equipe | Estoque');
  await page.reload();
  await titulo(page, 'Equipe').waitFor();
});

test('o erro aparece embaixo do campo, e o cursor já está nele', async (t) => {
  const { email } = await sistema.pessoa('Beto');
  const page = await abrir(t, '/');
  const [campoEmail, campoSenha] = [page.getByLabel('E-mail'), page.getByLabel('Senha')];

  await botao(page, 'Entrar').click();
  await page.getByText('Escreva o e-mail inteiro, como ana@exemplo.com.').waitFor();
  assert.ok(await page.getByText('Escreva a senha.').isVisible());
  assert.ok(await temFoco(campoEmail));

  await entrar(page, email, 'outra senha');
  await page.getByText('E-mail ou senha não conferem.').waitFor();
  assert.deepEqual([await campoEmail.inputValue(), await campoSenha.inputValue()], [email, '']);
  assert.ok(await temFoco(campoSenha));

  await page.keyboard.type(SENHA);
  await page.keyboard.press('Enter');
  await quem(page, 'Beto').waitFor();
});

test('depois de muitos erros, diz quanto esperar', async (t) => {
  const { email } = await sistema.pessoa('Bruna');
  await sistema.pedir('POST', '/entrar', { email, senha: 'x' }, { 'X-Forwarded-For': '127.0.0.1' });
  for (let i = 0; i < 9; i++) await sistema.pedir('POST', '/entrar', { email, senha: 'x' }, { 'X-Forwarded-For': '127.0.0.1' });
  const page = await abrir(t, '/');

  await entrar(page, email);

  await page.getByRole('alert').waitFor();
  assert.equal(await page.getByRole('alert').innerText(), 'Muitas tentativas. Espere 10 minutos e tente de novo.');
  assert.equal(await page.getByLabel('Senha').inputValue(), SENHA, 'o que foi digitado continua lá');
});

test('trocar de pessoa sai da conta, tira tudo da tela e deixa outra entrar', async (t) => {
  const [caio, duda] = [await sistema.pessoa('Caio'), await sistema.pessoa('Duda')];
  await sistema.pessoa('Davi');
  const page = await abrirComo(t, caio, '/equipe');
  await botao(page, 'Desligar Davi').click();
  await page.getByText('Davi não entra mais').waitFor();

  await botao(page, 'Trocar pessoa').click();
  await titulo(page, 'Entrar').waitFor();
  assert.equal(await page.getByText('Davi').count(), 0, 'o recado continuou na tela de quem não entrou');
  assert.equal(new URL(page.url()).pathname, '/');
  assert.equal(await page.getByText('Entre de novo').count(), 0);
  await page.reload();
  await entrar(page, duda.email);

  await quem(page, 'Duda').waitFor();
});

test('se não der para sair, avisa e continua na conta', async (t) => {
  const page = await abrirComo(t, await sistema.pessoa('Dora'), '/equipe');
  await page.route('**/api/sair', (rota) => rota.abort());

  await botao(page, 'Trocar pessoa').click();

  await page.getByText('O servidor não respondeu.').waitFor();
  assert.ok(await quem(page, 'Dora').isVisible());
});

test('quem recebeu a senha de outra pessoa só passa depois de escolher a própria', async (t) => {
  const { id, email } = await sistema.pessoa('Eva');
  await sistema.banco.usuario.update({ where: { id }, data: { trocarSenha: true } });
  const page = await abrir(t, '/equipe', CELULAR);
  await entrar(page, email);
  await titulo(page, 'Escolha a sua senha').waitFor();
  const [nova, repetida] = [page.getByLabel('Nova senha, com 8 letras ou mais'), page.getByLabel('Repita a nova senha')];
  const gravar = async (senha: string, outraVez: string, frase: string) => {
    await nova.fill(senha);
    await repetida.fill(outraVez);
    await botao(page, 'Gravar').click();
    await page.getByText(frase).waitFor();
  };

  await gravar(NOVA, 'jangada azul de noite', 'As duas senhas não são iguais.');
  assert.ok(await temFoco(repetida));
  await gravar('eva12345', 'eva12345', 'Fácil de adivinhar. Junte duas ou três palavras que não lembrem a loja nem a pessoa.');
  await gravar(SENHA, SENHA, 'Escolha uma senha diferente da atual.');
  assert.ok(await temFoco(nova));
  await page.reload();
  await titulo(page, 'Escolha a sua senha').waitFor();
  await nova.fill(NOVA);
  await repetida.fill(NOVA);
  await botao(page, 'Gravar').click();

  await titulo(page, 'Equipe').waitFor();
  await botao(page, 'Trocar pessoa').click();
  await entrar(page, email, NOVA);
  await quem(page, 'Eva').waitFor();
});

test('quem ainda não escolheu a senha pode dar lugar a outra pessoa', async (t) => {
  const { id, cookie } = await sistema.pessoa('Enzo');
  await sistema.banco.usuario.update({ where: { id }, data: { trocarSenha: true } });
  const page = await abrirComo(t, { cookie }, '/');

  await botao(page, 'Trocar pessoa').click();

  await titulo(page, 'Entrar').waitFor();
});

test('se a entrada vence no meio do uso, explica, e depois volta para a mesma tela', async (t) => {
  const fabi = await sistema.pessoa('Fabi');
  const page = await abrirComo(t, fabi, '/equipe');
  await titulo(page, 'Equipe').waitFor();
  await sistema.banco.usuario.update({ where: { id: fabi.id }, data: { sessaoDesde: new Date() } });

  await botao(page, 'Nova pessoa').click();
  await botao(page, 'Gravar').click();

  await page.getByText('Entre de novo para continuar.').waitFor();
  await entrar(page, fabi.email);
  await titulo(page, 'Equipe').waitFor();
});

test('se outra aba trocou a pessoa, esta mostra quem está usando agora, sem nada do que a outra abriu', async (t) => {
  const [gil, hugo] = [await sistema.pessoa('Gil'), await sistema.pessoa('Hugo')];
  const page = await abrirComo(t, gil, '/equipe');
  await quem(page, 'Gil').waitFor();
  await botao(page, 'Nova pessoa').click();
  await page.getByRole('dialog').waitFor();
  const outra = await page.context().newPage();
  await outra.goto(page.url());
  await botao(outra, 'Trocar pessoa').click();
  await entrar(outra, hugo.email);
  await quem(outra, 'Hugo').waitFor();

  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  await quem(page, 'Hugo').waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0);
});

test('uma resposta atrasada sobre quem está usando não desfaz a entrada nem a saída', async (t) => {
  const { email } = await sistema.pessoa('Heitor');
  const page = await abrir(t, '/equipe');
  await titulo(page, 'Entrar').waitFor();

  const ninguemEntrou = await conferenciaPresa(page);
  await entrar(page, email);
  await titulo(page, 'Equipe').waitFor();
  await ninguemEntrou();
  assert.ok(await quem(page, 'Heitor').isVisible(), 'a resposta de antes tirou da tela quem acabou de entrar');

  const eraHeitor = await conferenciaPresa(page);
  await botao(page, 'Trocar pessoa').click();
  await titulo(page, 'Entrar').waitFor();
  await eraHeitor();
  assert.ok(await titulo(page, 'Entrar').isVisible(), 'a resposta de antes trouxe de volta quem saiu');
});

test('Ctrl + clique num item do menu abre outra aba, e esta continua onde estava', async (t) => {
  const page = await abrirComo(t, await sistema.pessoa('Igor'), '/equipe');

  const [outra] = await Promise.all([
    page.context().waitForEvent('page'),
    page.getByRole('link', { name: 'Vender', exact: true }).click({ modifiers: ['ControlOrMeta'] }),
  ]);

  await titulo(outra, 'Vender').waitFor();
  assert.ok(await titulo(page, 'Equipe').isVisible());
});

test('sem resposta do servidor, diz o que fazer e deixa tentar de novo', async (t) => {
  const page = await abrirComo(t, await sistema.pessoa('Iara'), '/equipe');
  await page.route('**/api/eu', (rota) => rota.abort());
  await page.reload();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.getByRole('alert').innerText(), 'O servidor não respondeu. Confira a internet e tente de novo.');

  await page.unroute('**/api/eu');
  await botao(page, 'Tentar de novo').click();

  await titulo(page, 'Equipe').waitFor();
});

test('nada corta nem encosta na entrada, e o Tab passa por tudo', async (t) => {
  const { id, email } = await sistema.pessoa('Joana');
  await sistema.banco.usuario.update({ where: { id }, data: { trocarSenha: true } });
  const page = await abrir(t, '/');
  await titulo(page, 'Entrar').waitFor();
  await page.addStyleTag(LETRA_LARGA);
  assert.deepEqual(await percorrerComTab(page), { semFoco: [], semContorno: [] });
  await botao(page, 'Entrar').click();
  await page.getByText('Escreva a senha.').waitFor();
  assert.deepEqual(await defeitosEmTodaLargura(page), []);

  await entrar(page, email);
  await titulo(page, 'Escolha a sua senha').waitFor();
  assert.deepEqual(await percorrerComTab(page), { semFoco: [], semContorno: [] });
  await page.getByLabel('Repita a nova senha').fill('x');
  await page.keyboard.press('Enter');
  await page.getByText('As duas senhas não são iguais.').waitFor();
  assert.deepEqual(await defeitosEmTodaLargura(page), []);
});

test('os testes acima rodam 80% do código da entrada', () => {
  const arquivos = globSync(['src/*.tsx', 'src/lib/*.{ts,tsx}', 'src/telas/{entrar,porta,minha-senha}.tsx'], { cwd: fileURLToPath(new URL('..', import.meta.url)) });
  assert.ok(arquivos.length >= 7, `não achei os arquivos: ${arquivos.join(', ')}`);
  assert.deepEqual(arquivos.map((arquivo) => [arquivo, Math.floor(cobertura(arquivo))] as const).filter(([, parte]) => parte < 80), []);
});
