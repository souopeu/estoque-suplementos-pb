import { randomBytes } from 'node:crypto';
import { after } from 'node:test';
import { PrismaClient } from '@prisma/client';

const endereco = (usuario: string, banco: string) => `postgresql://${usuario}@127.0.0.1:5436/${banco}`;

// Um banco vazio só para o arquivo de teste que chamou. "app" é o usuário do sistema; "dono", o que cria as tabelas.
export async function bancoNovo() {
  const nome = `teste_${randomBytes(6).toString('hex')}`;
  const servidor = new PrismaClient({ datasourceUrl: endereco('dono', 'postgres') });
  await servidor.$executeRawUnsafe(`CREATE DATABASE ${nome} TEMPLATE modelo`);
  await servidor.$disconnect();

  const app = new PrismaClient({ datasourceUrl: endereco('app', nome) });
  const dono = new PrismaClient({ datasourceUrl: endereco('dono', nome) });
  after(() => Promise.all([app.$disconnect(), dono.$disconnect()]));
  return { app, dono };
}
