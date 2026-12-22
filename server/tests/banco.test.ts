import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import type { PrismaClient } from '@prisma/client';
import { bancoNovo } from './banco-novo';

const TABELAS = [
  'Caixa',
  'Configuracao',
  'Gravacao',
  'HistoricoPreco',
  'Lote',
  'MovimentoCaixa',
  'MovimentoEstoque',
  'PagamentoVenda',
  'Produto',
  'Usuario',
  'Venda',
  'VendaItem',
];
const SO_INCLUI = ['HistoricoPreco', 'MovimentoCaixa', 'MovimentoEstoque', 'PagamentoVenda'];
const SEM_PERMISSAO = /permission denied/;

let app: PrismaClient;
let dono: PrismaClient;

const recusa = (quem: PrismaClient, sql: string, motivo: RegExp) =>
  assert.rejects(quem.$executeRawUnsafe(sql), motivo, sql);

before(async () => {
  ({ app, dono } = await bancoNovo());

  // Uma linha em cada tabela, gravada pelo próprio usuário do sistema.
  const dia = new Date('2026-12-22');
  await app.configuracao.create({ data: { nomeLoja: 'Loja de teste' } });
  await app.gravacao.create({ data: { chave: 'chave-1' } });
  const usuario = await app.usuario.create({ data: { nome: 'Ana', email: 'ana@exemplo.com', senhaHash: '-' } });
  const autor = { usuarioId: usuario.id };
  const produto = await app.produto.create({ data: { numero: 1, nome: 'Creatina', marca: 'Marca', precoVenda: 10 } });
  await app.historicoPreco.create({ data: { produtoId: produto.id, precoCusto: 6, precoVenda: 10, ...autor } });
  const lote = await app.lote.create({ data: { produtoId: produto.id, validade: new Date('2027-08-31'), quantidade: 5 } });
  const caixa = await app.caixa.create({ data: { dia, valorAbertura: 50, abertoPorId: usuario.id } });
  await app.movimentoCaixa.create({ data: { caixaId: caixa.id, valor: -5, motivo: 'Troco', ...autor } });
  const venda = await app.venda.create({
    data: {
      caixaId: caixa.id,
      total: 10,
      ...autor,
      itens: { create: { produtoId: produto.id, quantidade: 1, precoUnitario: 10, total: 10, custo: 6 } },
      pagamentos: { create: { caixaId: caixa.id, forma: 'PIX', valor: 10 } },
    },
  });
  await app.movimentoEstoque.create({
    data: {
      produtoId: produto.id,
      loteId: lote.id,
      vendaId: venda.id,
      tipo: 'VENDA',
      quantidade: -1,
      saldoApos: 4,
      custoUnitario: 6,
      ...autor,
    },
  });
});

test('a migração monta as 12 tabelas num PostgreSQL 17 vazio', async () => {
  const [{ versao }] = await dono.$queryRaw<{ versao: string }[]>`SELECT current_setting('server_version') AS versao`;
  const tabelas = await dono.$queryRaw<{ nome: string }[]>`
    SELECT tablename::text AS nome FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;

  assert.match(versao, /^17\./);
  assert.deepEqual(tabelas.map((t) => t.nome).sort(), TABELAS);
});

test('um lote nunca fica com quantidade negativa', () =>
  recusa(app, 'UPDATE "Lote" SET quantidade = -1', /lote_nunca_negativo/));

test('um item vendido tem quantidade maior que zero e total que não é negativo', async () => {
  const item = (quantidade: number, total: number) =>
    app.vendaItem.create({ data: { vendaId: 1, produtoId: 1, quantidade, precoUnitario: 10, total, custo: 0 } });

  await assert.rejects(item(0, 0), /item_inteiro_positivo/);
  await assert.rejects(item(-1, 10), /item_inteiro_positivo/);
  await assert.rejects(item(1, -0.01), /item_inteiro_positivo/);
});

test('a configuração tem uma linha só', () =>
  assert.rejects(app.configuracao.create({ data: { id: 2, nomeLoja: 'Outra' } }), /uma_linha_so/));

test('há um caixa por dia e um só aberto', async () => {
  const abrir = (dia: string, fechadoEm?: Date) =>
    app.caixa.create({ data: { dia: new Date(dia), valorAbertura: 0, abertoPorId: 1, fechadoEm } });

  await assert.rejects(abrir('2026-12-22', new Date()), { code: 'P2002' }, 'o mesmo dia duas vezes');
  await assert.rejects(abrir('2026-12-23'), { code: 'P2002' }, 'outro dia, com o primeiro ainda aberto');
  await abrir('2026-12-21', new Date());
});

test('a mesma chave de gravação não entra duas vezes', () =>
  assert.rejects(app.gravacao.create({ data: { chave: 'chave-1' } }), { code: 'P2002' }));

for (const tabela of SO_INCLUI) {
  test(`${tabela} só aceita inclusão, até para o dono do banco`, async () => {
    for (const sql of [`UPDATE "${tabela}" SET id = id`, `DELETE FROM "${tabela}"`, `TRUNCATE "${tabela}"`]) {
      await recusa(app, sql, SEM_PERMISSAO);
      await recusa(dono, sql, /não se altera nem se apaga/);
    }
  });
}

test('o sistema não muda o que foi vendido', async () => {
  await recusa(app, 'UPDATE "Venda" SET total = 1', SEM_PERMISSAO);
  await recusa(app, 'UPDATE "Venda" SET "usuarioId" = 1', SEM_PERMISSAO);
  await recusa(app, 'UPDATE "VendaItem" SET total = 1', SEM_PERMISSAO);
});

test('o sistema só apaga chaves de gravação', async () => {
  for (const tabela of TABELAS.filter((nome) => nome !== 'Gravacao')) {
    await recusa(app, `DELETE FROM "${tabela}"`, SEM_PERMISSAO);
  }
  await app.gravacao.create({ data: { chave: 'velha' } });

  assert.deepEqual(await app.gravacao.deleteMany({ where: { chave: 'velha' } }), { count: 1 });
});

test('o sistema não mexe na estrutura nem na lista de migrações', async () => {
  await recusa(app, 'CREATE TABLE x (a int)', SEM_PERMISSAO);
  await recusa(app, 'DROP TABLE "Lote"', /must be owner/);
  await recusa(app, 'ALTER TABLE "Lote" DROP CONSTRAINT lote_nunca_negativo', /must be owner/);
  await recusa(app, 'ALTER TABLE "MovimentoEstoque" DISABLE TRIGGER ALL', /must be owner/);
  await recusa(app, 'SELECT * FROM "_prisma_migrations"', SEM_PERMISSAO);
});

test('o sistema muda o que precisa mudar', async () => {
  const onde = { where: { id: 1 } };

  await app.usuario.update({ ...onde, data: { ativo: false } });
  await app.produto.update({ ...onde, data: { precoVenda: 12, contadoEm: new Date(), contadoPorId: 1 } });
  await app.lote.update({ ...onde, data: { quantidade: { decrement: 1 } } });
  await app.gravacao.update({ where: { chave: 'chave-1' }, data: { resposta: { venda: 1 } } });
  await app.configuracao.update({ ...onde, data: { ultimaCopiaEm: new Date() } });
  await app.venda.update({
    ...onde,
    data: { canceladaNoCaixaId: 1, canceladaPorId: 1, canceladaEm: new Date() },
  });
  await app.caixa.update({ ...onde, data: { valorContado: 55, fechadoPorId: 1, fechadoEm: new Date() } });
});
