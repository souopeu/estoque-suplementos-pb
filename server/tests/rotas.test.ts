import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { criarApp } from '../src/app';

// Um endereço de cada módulo do Sistema Mercado que a loja não usa.
const SEM_USO = [
  'assistente/historico',
  'atualizacao',
  'backup',
  'clientes',
  'clientes/fiado/resumo',
  'configuracoes/mercado',
  'eventos',
  'financeiro/categorias',
  'fiscal/notas',
  'fornecedores',
  'gps/rastreadores',
  'impressao/zebra.zpl',
  'logs',
  'lojas',
  'migracao/campos',
  'pedidos-venda',
  'permissoes',
  'plataforma',
  'promocoes',
  'publico/gps/osmand',
  'push/chave',
  'receitas',
  'terceiros',
  'veiculos',
];

let servidor: Server;
let api: string;

before(async () => {
  servidor = criarApp().listen(0);
  await new Promise((pronto) => servidor.once('listening', pronto));
  api = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
});

after(() => servidor.close());

test('o servidor responde que está ligado', async () => {
  const resposta = await fetch(`${api}/saude`);

  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { ok: true });
});

for (const rota of SEM_USO) {
  test(`/api/${rota} não existe`, async () => {
    const resposta = await fetch(`${api}/${rota}`);

    assert.equal(resposta.status, 404);
    assert.deepEqual(await resposta.json(), { erro: 'Rota não encontrada' });
  });
}
