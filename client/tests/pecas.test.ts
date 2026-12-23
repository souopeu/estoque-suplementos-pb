import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Locator, Page } from 'playwright-core';
import { acharDefeitos } from './defeitos.ts';
import { abrir, cobertura, defeitosEmTodaLargura, percorrerComTab } from './navegador.ts';

const COMPUTADOR = 1366;
const CELULAR = 390;

const peca = (page: Page, nome: string) => page.getByRole('region', { name: nome, exact: true });
const estado = (page: Page, nome: string, qual: string) =>
  peca(page, nome).locator('figure').filter({ has: page.locator('figcaption').getByText(qual, { exact: true }) });
const temFoco = (alvo: Locator) => alvo.evaluate((el) => el === document.activeElement);
const caixa = async (alvo: Locator) => (await alvo.boundingBox())!;
/** Onde a letra está de verdade, sem a margem de quem a guarda. */
const letra = (alvo: Locator) =>
  alvo.evaluate((el) => {
    const trecho = document.createRange();
    trecho.selectNodeContents(el);
    const { x, y, right, bottom } = trecho.getBoundingClientRect();
    return { x, y, right, bottom };
  });

/** O que o plano pede que apareça, e a prova de que o estado é de verdade. */
const ESTADOS = {
  Botão: ['normal', 'mouse em cima', 'foco', 'desligado', 'gravando'],
  Campo: ['normal', 'foco', 'desligado', 'erro'],
  Aviso: ['informação', 'atenção', 'perigo'],
  Lista: ['normal', 'carregando', 'vazio', 'erro'],
  Tabela: ['normal', 'mouse em cima', 'foco', 'carregando', 'vazio', 'erro'],
  Menu: ['normal', 'mouse em cima', 'foco'],
};
const PROVA: Record<string, string> = {
  'mouse em cima': '.com-mouse',
  foco: '.com-foco',
  desligado: ':disabled',
  gravando: '[aria-disabled="true"]',
  carregando: '[aria-busy="true"]',
  vazio: '.vazio',
  erro: '[aria-invalid="true"], [role="alert"]',
};

test('a página mostra cada peça em todos os estados', async (t) => {
  const page = await abrir(t, 'pecas.html');
  for (const [nome, estados] of Object.entries(ESTADOS)) {
    for (const qual of estados) {
      const quadro = estado(page, nome, qual);
      assert.equal(await quadro.count(), 1, `${nome}: falta "${qual}"`);
      if (PROVA[qual]) assert.ok(await quadro.locator(PROVA[qual]).count(), `${nome}: "${qual}" é só o nome`);
    }
  }
});

test('passar o mouse e focar mudam o que se vê', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const iguais = await page.locator('.com-mouse, .com-foco').evaluateAll((els) =>
    els.filter((el) => {
      const ver = () => {
        const { backgroundColor, borderColor, outline } = getComputedStyle(el);
        return `${backgroundColor} ${borderColor} ${outline}`;
      };
      const parado = ver();
      const classes = el.getAttribute('class')!;
      el.setAttribute('class', classes.replace(/com-(mouse|foco)/, ''));
      const normal = ver();
      el.setAttribute('class', classes);
      return parado === normal;
    }).map((el) => el.outerHTML),
  );
  assert.deepEqual(iguais, []);
});

test('o Tab passa por tudo o que se toca, com o contorno inteiro', async (t) => {
  for (const largura of [COMPUTADOR, CELULAR]) {
    const page = await abrir(t, 'pecas.html', largura);
    assert.deepEqual(await percorrerComTab(page), { semFoco: [], semContorno: [] }, `${largura} px`);
  }
});

test('o campo diz o que está errado e como consertar', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const campo = estado(page, 'Campo', 'erro').getByLabel('Validade');
  assert.equal(await campo.getAttribute('aria-invalid'), 'true');
  const frase = await campo.evaluate((el) => document.getElementById(el.getAttribute('aria-describedby')!)!.textContent);
  assert.equal(frase, 'Escreva assim: 06/2028.');

  await peca(page, 'Campo').getByText('Quantidade', { exact: true }).first().click();
  assert.ok(await temFoco(estado(page, 'Campo', 'normal').getByLabel('Quantidade')), 'tocar no rótulo não leva ao campo');
  await page.getByRole('textbox', { name: 'Procurar produto' }).fill('creatina');

  const motivo = page.getByRole('combobox', { name: 'Motivo' }).first();
  await motivo.focus();
  await page.keyboard.press('Q');
  assert.equal(await motivo.inputValue(), 'Quebrou ou estragou');
});

test('a janela vai ao campo com erro, grava uma vez só e o botão não muda de tamanho', async (t) => {
  const page = await abrir(t, 'pecas.html');
  await page.getByRole('button', { name: 'Nova pessoa' }).click();
  const janela = page.getByRole('dialog', { name: 'Nova pessoa' });
  const [nome, senha, gravar] = [janela.getByLabel('Nome'), janela.getByLabel('Senha'), janela.locator('[type=submit]')];
  assert.ok(await temFoco(nome), 'a janela não começa no primeiro campo');

  await nome.fill('Caio');
  await gravar.click();
  assert.ok(await temFoco(senha), 'o foco não foi para o campo com erro');
  assert.ok(await janela.getByText('A senha precisa de 8 letras ou mais.').isVisible());

  await senha.fill('12345678');
  const antes = await caixa(gravar);
  await gravar.dblclick();
  await page.keyboard.press('Enter');
  assert.equal(await gravar.innerText(), 'Gravando…');
  assert.deepEqual(await caixa(gravar), antes);
  assert.ok(await temFoco(gravar), 'o botão perdeu o foco enquanto grava');

  await janela.waitFor({ state: 'hidden' });
  assert.equal(await peca(page, 'Janela').getByRole('listitem').filter({ hasText: 'Caio' }).count(), 1);
  assert.equal(await page.getByRole('status').filter({ hasText: 'Caio' }).innerText(), 'Caio já pode entrar.');
});

test('a janela prende o foco, e só Esc e Desistir fecham', async (t) => {
  for (const largura of [COMPUTADOR, CELULAR]) {
    const page = await abrir(t, 'pecas.html', largura);
    const quemAbriu = page.getByRole('button', { name: 'Nova pessoa' });
    const janela = page.getByRole('dialog', { name: 'Nova pessoa' });
    await quemAbriu.click();
    await janela.getByLabel('Nome').fill('Ana');
    await page.mouse.click(4, 4);
    assert.equal(await janela.getByLabel('Nome').inputValue(), 'Ana', 'tocar fora perdeu o que foi digitado');
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      assert.ok(await janela.evaluate((el) => document.activeElement === document.body || el.contains(document.activeElement)), 'o foco saiu da janela');
    }
    const [gravar, desistir] = [await caixa(janela.locator('[type=submit]')), await caixa(janela.getByRole('button', { name: 'Desistir' }))];
    assert.ok(gravar.x < desistir.x, 'como em todo formulário, Gravar vem primeiro');
    if (largura === CELULAR) {
      assert.equal(gravar.width, desistir.width, 'no celular os dois botões dividem a linha');
      const { x, y, width, height } = await caixa(janela);
      assert.deepEqual([x, width, Math.round(y + height)], [0, CELULAR, 768], 'no celular a janela fica embaixo, na largura toda');
    }

    await page.keyboard.press('Escape');
    assert.ok(await janela.isHidden(), 'Esc não fechou');
    assert.ok(await temFoco(quemAbriu), 'o foco não voltou para quem abriu');
    await quemAbriu.click();
    await janela.getByRole('button', { name: 'Desistir' }).click();
    assert.ok(await janela.isHidden(), 'Desistir não fechou');
    assert.ok(await temFoco(quemAbriu), 'o foco não voltou para quem abriu');
  }
});

test('a pergunta abre no lugar, guarda o que foi digitado se falhar, e só some quando grava ou a pessoa desiste', async (t) => {
  for (const largura of [COMPUTADOR, CELULAR]) {
    const page = await abrir(t, 'pecas.html', largura);
    const quadro = peca(page, 'Pergunta no lugar');
    const quemAbriu = quadro.getByRole('button', { name: 'Corrigir' });
    const campo = quadro.getByLabel('Quantidade certa');
    await quemAbriu.click();
    assert.ok(await temFoco(campo), 'o cursor não foi para o campo');
    const [linha, pergunta] = [await caixa(quadro.getByRole('listitem')), await caixa(quadro.locator('form'))];
    assert.equal(pergunta.x - linha.x, linha.x + linha.width - pergunta.x - pergunta.width, 'a pergunta não ocupa a linha inteira');

    await page.keyboard.press('Escape');
    assert.equal(await campo.count(), 0, 'Esc não fechou');
    assert.ok(await temFoco(quemAbriu), 'o foco não voltou para quem abriu');

    await quemAbriu.click();
    await campo.fill('9');
    await page.keyboard.press('Enter');
    await quadro.getByRole('alert').waitFor();
    assert.equal(await campo.inputValue(), '9');
    await page.keyboard.press('Enter');
    await page.getByText('Agora são 9.').waitFor();
    assert.equal(await campo.count(), 0);
  }
});

test('o recado aparece embaixo e some em 5 segundos', async (t) => {
  const page = await abrir(t, 'pecas.html', CELULAR);
  await page.clock.install();
  const recado = page.getByText(/^Entraram 12\./);
  await page.getByRole('button', { name: 'Mostrar o recado' }).click();
  const [dele, daBarra] = [await caixa(recado), await caixa(page.getByRole('navigation', { name: 'Menu do celular' }))];
  assert.ok(dele.y + dele.height <= daBarra.y, 'o recado cobre a barra');
  await page.clock.runFor(4000);
  assert.ok(await recado.isVisible(), 'sumiu cedo demais');
  await page.clock.runFor(1100);
  assert.equal(await recado.count(), 0, 'não sumiu');
});

test('sem internet, a faixa fica no topo até ela voltar', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const faixa = page.locator('output').getByText('Sem internet.');
  assert.equal(await faixa.count(), 0);
  await page.context().setOffline(true);
  await faixa.waitFor();
  const { x, y, width } = await caixa(faixa);
  assert.deepEqual([x, y, width], [0, 0, COMPUTADOR]);
  await page.context().setOffline(false);
  await faixa.waitFor({ state: 'detached' });
});

test('na tabela se escolhe com o teclado e com o mouse', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const tabela = estado(page, 'Tabela', 'normal').getByRole('table', { name: 'Produtos' });
  const escolhido = tabela.locator('[aria-current="true"]');
  await tabela.getByRole('button', { name: /^Creatina/ }).focus();
  await page.keyboard.press('Enter');
  assert.match(await escolhido.innerText(), /^Creatina/);
  await tabela.getByRole('row').last().getByRole('cell').last().click();
  assert.match(await escolhido.innerText(), /^Ômega 3/);
  assert.equal(await escolhido.count(), 1);
});

test('no celular a tabela vira lista, com o valor em cima e a unidade em palavra', async (t) => {
  for (const [largura, lista] of [[1021, false], [1020, true], [360, true]] as const) {
    const page = await abrir(t, 'pecas.html', largura);
    const tabela = estado(page, 'Tabela', 'normal').getByRole('table');
    const linha = tabela.getByRole('row').filter({ hasText: 'Creatina' });
    const [nome, valor, segundo] = [linha.locator('[data-celular=nome]'), linha.locator('[data-celular=valor]'), linha.locator('[data-celular=segundo]')];
    assert.equal(await tabela.getByText('Vence primeiro').isVisible(), !lista, `${largura} px: títulos das colunas`);
    assert.equal(await linha.getByText('na loja').isVisible(), lista, `${largura} px: unidade em palavra`);
    const [n, v, s] = [await letra(nome), await letra(valor), await letra(segundo)];
    assert.equal(v.bottom <= s.y + 1 && n.right <= v.x && Math.abs(v.right - s.right) < 1, lista, `${largura} px: lugar de cada um`);

    const comprido = tabela.getByRole('row').filter({ hasText: 'Colágeno' });
    const vao = (await letra(comprido.locator('[data-celular=segundo]'))).y - (await letra(comprido.locator('[data-celular=valor]'))).bottom;
    assert.ok(Math.abs(vao - (s.y - v.bottom)) < 1, `${largura} px: o nome comprido separa o preço da quantidade`);

    const dia = estado(page, 'Tabela', 'dias fechados').getByRole('row').filter({ hasText: '22/12' });
    const [d, quem] = [await letra(dia.locator('[data-celular=nome]')), await letra(dia.locator('[data-celular=abaixo]'))];
    assert.equal(quem.x === d.x && quem.y >= d.bottom - 1, lista, `${largura} px: quem fechou fica embaixo do dia`);
  }
});

test('na lista, a validade, a quantidade e o botão ficam ao lado no computador e empilhados no celular', async (t) => {
  for (const [largura, empilha] of [[1021, false], [1020, true], [360, true]] as const) {
    const page = await abrir(t, 'pecas.html', largura);
    const linha = estado(page, 'Lista', 'normal').getByRole('listitem').filter({ hasText: 'Ômega 3' });
    const [nome, validade, quantos, botao] = await Promise.all([linha.locator('.produto'), linha.locator('.etiqueta'), linha.getByText('2 un.'), linha.getByRole('button')].map(caixa));
    for (const [antes, depois] of [[validade, quantos], [quantos, botao]]) {
      const embaixo = depois.y >= antes.y + antes.height && Math.abs(depois.x + depois.width - antes.x - antes.width) < 1;
      assert.equal(embaixo, empilha, `${largura} px: um embaixo do outro, pela direita`);
      assert.equal(depois.x >= antes.x + antes.width, !empilha, `${largura} px: um ao lado do outro`);
    }
    assert.ok(nome.x + nome.width < validade.x, `${largura} px: o nome fica à esquerda`);
  }
});

test('o detalhe segue o nome do produto em letra menor, e a marca vem embaixo', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const produto = estado(page, 'Tabela', 'normal').locator('.produto').filter({ hasText: 'Colágeno' });
  const [inteiro, detalhe, marca] = [await letra(produto.locator('b')), await letra(produto.locator('b > small')), await letra(produto.locator('b + small'))];
  assert.ok(detalhe.x > inteiro.x && detalhe.right === inteiro.right && inteiro.bottom - inteiro.y < 30, 'o detalhe saiu da linha do nome');
  assert.ok(marca.x === inteiro.x && marca.y >= inteiro.bottom - 1, 'a marca saiu de baixo do nome');
});

test('lista e tabela têm a mesma margem, sem vão entre a divisão e a primeira linha', async (t) => {
  for (const largura of [COMPUTADOR, CELULAR]) {
    const page = await abrir(t, 'pecas.html', largura);
    const lista = estado(page, 'Lista', 'normal');
    const [doProduto, daTabela, daEspera] = [
      await caixa(lista.locator('.foto').first()),
      await caixa(estado(page, 'Tabela', 'normal').locator('.foto').first()),
      await caixa(estado(page, 'Lista', 'carregando').locator('.carregando').first()),
    ];
    assert.deepEqual([daTabela.x, daEspera.x], [doProduto.x, doProduto.x], `${largura} px: começo da linha`);

    const [divisao, linha] = [await caixa(lista.locator('.grupo').first()), await caixa(lista.getByRole('listitem').first())];
    assert.equal(Math.round(linha.y), Math.round(divisao.y + divisao.height), `${largura} px: vão depois da divisão`);

    const daCreatina = estado(page, 'Tabela', 'normal').getByRole('row').filter({ hasText: 'Creatina' });
    const [foto, inteira] = [await caixa(daCreatina.locator('.foto')), await caixa(daCreatina)];
    assert.ok(Math.abs(2 * foto.y + foto.height - 2 * inteira.y - inteira.height) <= 2, `${largura} px: foto fora do meio da linha`);
  }
});

test('o passo soma, tira, para no zero e deixa digitar na contagem', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const venda = page.getByRole('group', { name: 'Creatina' });
  const [tirar, somar] = [venda.getByRole('button', { name: 'Tirar um' }), venda.getByRole('button', { name: 'Somar um' })];
  await somar.click();
  await somar.press('Enter');
  assert.equal(await venda.getByRole('status').innerText(), '3');
  for (let i = 0; i < 3; i++) await tirar.press('Space');
  assert.equal(await venda.getByRole('status').innerText(), '0');
  assert.ok(await tirar.isDisabled(), 'dá para tirar do zero');

  const contagem = page.getByRole('group', { name: 'Validade 06/2028' });
  const numero = contagem.getByRole('textbox');
  assert.deepEqual([await numero.inputValue(), await numero.getAttribute('placeholder')], ['', '?']);
  await contagem.getByRole('button', { name: 'Somar um' }).click();
  assert.equal(await numero.inputValue(), '1');
  await numero.click();
  await page.keyboard.type('2a4');
  assert.equal(await numero.inputValue(), '24', 'o número novo troca o antigo, e letra não entra');
  await numero.fill('');
  assert.equal(await numero.inputValue(), '', 'apagar volta para "ainda não contado"');
});

test('filtro e aba dizem qual está escolhido', async (t) => {
  const page = await abrir(t, 'pecas.html');
  const filtros = page.getByRole('group', { name: 'Mostrar' });
  await filtros.getByRole('button', { name: 'Estoque baixo 4' }).press('Space');
  assert.deepEqual(await filtros.locator('[aria-pressed="true"]').allInnerTexts(), ['Estoque baixo 4']);
  const abas = page.getByRole('navigation', { name: 'Partes do Estoque' });
  await abas.getByRole('link', { name: 'Validade' }).press('Enter');
  assert.deepEqual(await abas.locator('[aria-current="page"]').allInnerTexts(), ['Validade']);
});

test('o menu fica ao lado no computador e embaixo no celular', async (t) => {
  const ITENS = ['Início', 'Vender', 'Estoque', 'Vendas', 'Caixa', 'Relatórios', 'Equipe'];
  const grande = await abrir(t, 'pecas.html');
  const menu = grande.getByRole('navigation', { name: 'Menu', exact: true });
  assert.deepEqual((await menu.getByRole('link').allInnerTexts()).map((texto) => texto.split('\n')[0]), ITENS);
  assert.ok(await menu.getByRole('link', { name: 'Início 3 para resolver' }).isVisible());
  await menu.getByRole('link', { name: 'Vendas' }).click();
  assert.deepEqual(await menu.locator('[aria-current="page"]').allInnerTexts(), ['Vendas']);
  assert.ok(await grande.getByRole('navigation', { name: 'Menu do celular' }).isHidden());

  const pequeno = await abrir(t, 'pecas.html', CELULAR);
  const barra = pequeno.getByRole('navigation', { name: 'Menu do celular' });
  assert.ok(await pequeno.getByRole('navigation', { name: 'Menu', exact: true }).isHidden());
  assert.deepEqual((await barra.getByRole('link').allInnerTexts()).map((texto) => texto.split('\n')[0]), ['Início', 'Vender', 'Estoque', 'Caixa', 'Mais']);
  await barra.getByRole('link', { name: 'Mais' }).click();
  assert.deepEqual(await barra.locator('[aria-current="page"]').allInnerTexts(), ['Mais']);
  const { x, y, width, height } = await caixa(barra);
  assert.deepEqual([x, width, y + height], [0, CELULAR, 768]);
});

test('numa tela baixa o menu rola, e dá para chegar no fim dele', async (t) => {
  // Notebook de 1366 × 768 no Windows com o aumento de 125%.
  const page = await abrir(t, 'pecas.html', 1093, 500);
  await page.getByRole('button', { name: 'Trocar pessoa' }).click();
  await page.getByRole('link', { name: 'Início' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 500, 'a página inteira rola, e só a tela deveria');
});

test('nada corta nem encosta, de 360 a 1920 px, com e sem a barra do Windows', async (t) => {
  const page = await abrir(t, 'pecas.html');
  assert.deepEqual(await defeitosEmTodaLargura(page), []);
});

test('nem com a janela aberta, sem internet e uma letra mais larga', async (t) => {
  const page = await abrir(t, 'pecas.html');
  await page.addStyleTag({ content: ':root { --familia-texto: Verdana, sans-serif }' });
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Mostrar o recado' }).click();
  await page.getByRole('button', { name: 'Nova pessoa' }).click();
  await page.locator('dialog [type=submit]').click();
  assert.deepEqual(await defeitosEmTodaLargura(page), []);
});

test('quem procura defeito acha o que foi plantado', async (t) => {
  const page = await abrir(t, 'pecas.html', CELULAR);
  await page.setContent(`<style>* { margin: 0; font: 16px/1.5 sans-serif } i { display: inline-block }</style>
    <div style="background: #fff; width: 90px; white-space: nowrap">Texto largo demais</div>
    <p style="color: #aaa">Texto apagado</p>
    <i>Nome</i><i>Preço</i>
    <button style="height: 20px">Tocar</button>
    <input value="Não cabe de jeito nenhum" style="width: 60px; font-size: 14px" aria-label="Campo" />
    <div style="overflow: hidden; width: 50px"><div style="width: 80px">a</div></div>
    <p style="width: 40px; overflow-wrap: anywhere">Partida</p>`);
  const achados = (await page.evaluate(acharDefeitos)).join('\n');
  for (const defeito of ['sai de lado', 'contraste 2', '"Nome" encosta em i "Preço"', 'pequeno para tocar', 'não cabe no campo', 'letra de 14px', '30 px mais largo', 'parte a palavra "Partida"']) {
    assert.ok(achados.includes(defeito), `não achou "${defeito}" em:\n${achados}`);
  }
});

test('os testes acima rodam 80% do código de cada peça', () => {
  const pecas = globSync('src/pecas/*.tsx', { cwd: fileURLToPath(new URL('..', import.meta.url)) });
  assert.ok(pecas.length >= 10, 'não achei as peças');
  assert.deepEqual(pecas.map((arquivo) => [arquivo, Math.floor(cobertura(arquivo))] as const).filter(([, parte]) => parte < 80), []);
});
