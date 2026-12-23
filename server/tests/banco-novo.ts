import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

// Com o computador ocupado, o Docker leva mais que os 5 segundos de costume para atender.
const endereco = (usuario: string, banco: string) => `postgresql://${usuario}@127.0.0.1:5436/${banco}?connect_timeout=30&pool_timeout=30`;

// Um banco vazio só para o arquivo de teste que chamou. "app" é o usuário do sistema; "dono", o que cria as tabelas.
export async function bancoNovo() {
  const nome = `teste_${randomBytes(6).toString('hex')}`;
  const servidor = new PrismaClient({ datasourceUrl: endereco('dono', 'postgres') });
  await servidor.$executeRawUnsafe(`CREATE DATABASE ${nome} TEMPLATE modelo`);
  await servidor.$disconnect();

  const app = new PrismaClient({ datasourceUrl: endereco('app', nome) });
  const dono = new PrismaClient({ datasourceUrl: endereco('dono', nome) });
  return { app, dono, endereco: endereco('app', nome) };
}
