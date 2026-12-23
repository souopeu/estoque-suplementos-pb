import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { type Sistema, ligar } from './servidor';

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

let pedir: Sistema['pedir'];
let cookie: string;

before(async () => {
  const sistema = await ligar();
  pedir = sistema.pedir;
  ({ cookie } = await sistema.pessoa('Ana'));
});

test('o servidor responde que está ligado', async () => {
  const { status, corpo } = await pedir('GET', '/saude');

  assert.deepEqual([status, corpo], [200, { ok: true }]);
});

for (const rota of SEM_USO) {
  test(`/api/${rota} não existe, nem para quem entrou`, async () => {
    const { status, corpo } = await pedir('GET', `/${rota}`, undefined, { Cookie: cookie });

    assert.deepEqual([status, corpo], [404, { erro: 'Rota não encontrada' }]);
  });
}

test('sem entrar, nem dá para saber o que existe', async () => {
  const { status, corpo } = await pedir('GET', '/qualquer-coisa');

  assert.deepEqual([status, corpo], [401, { erro: 'Entre para continuar.' }]);
});
