import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { tratarErro } from '../src/app';
import { HttpError, asyncHandler, idParam, validar } from '../src/lib/erros';

// Passa o erro por tratarErro e devolve o que a tela receberia.
function respostaPara(erro: unknown) {
  const recebido = { status: 0, corpo: {} as unknown };
  const res = {
    status(codigo: number) {
      recebido.status = codigo;
      return res;
    },
    json(corpo: unknown) {
      recebido.corpo = corpo;
      return res;
    },
  };
  tratarErro(erro, { method: 'POST', originalUrl: '/api/teste' } as Request, res as unknown as Response, () => {});
  return recebido;
}

const doBanco = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('detalhe interno do banco', { code, clientVersion: '5' });

test('erro inesperado vira 500 sem contar o motivo para a tela', (t: TestContext) => {
  const registro = t.mock.method(console, 'error', () => {});

  const resposta = respostaPara(new Error('senha do banco errada'));

  assert.deepEqual(resposta, { status: 500, corpo: { erro: 'Algo falhou no sistema. Espere um pouco e tente de novo.' } });
  assert.equal(registro.mock.callCount(), 1);
});

test('erro previsto leva a mensagem e os detalhes', () => {
  assert.deepEqual(respostaPara(new HttpError(409, 'O preço mudou', { total: 10 })), {
    status: 409,
    corpo: { erro: 'O preço mudou', detalhes: { total: 10 } },
  });
});

test('recusas conhecidas do banco e do corpo do pedido têm mensagem própria', () => {
  const casos: [unknown, number, string][] = [
    [doBanco('P2002'), 409, 'Registro duplicado'],
    [doBanco('P2025'), 404, 'Registro não encontrado'],
    [{ type: 'entity.parse.failed' }, 400, 'JSON inválido'],
    [{ type: 'entity.too.large' }, 413, 'Corpo da requisição grande demais'],
  ];

  for (const [erro, status, mensagem] of casos) {
    assert.deepEqual(respostaPara(erro), { status, corpo: { erro: mensagem } });
  }
});

test('número de registro no endereço só aceita inteiro', () => {
  const ler = (id: string) => idParam({ params: { id } } as unknown as Request);

  assert.equal(ler('42'), 42);
  for (const ruim of ['', '-1', '1.5', '1a', '99999999999999999999']) {
    assert.throws(() => ler(ruim), { status: 400 });
  }
});

test('dados fora do formato são recusados com 400', () => {
  const formato = z.object({ quantidade: z.number().int().positive() });

  assert.deepEqual(validar(formato, { quantidade: 2 }), { quantidade: 2 });
  assert.throws(() => validar(formato, { quantidade: -2 }), { status: 400, message: 'Dados inválidos' });
});

test('falha dentro de uma rota chega ao tratamento de erro', async () => {
  const falha = new Error('caiu');

  const recebida = await new Promise((resolve) => {
    asyncHandler(() => Promise.reject(falha))({} as Request, {} as Response, resolve);
  });

  assert.equal(recebida, falha);
});
