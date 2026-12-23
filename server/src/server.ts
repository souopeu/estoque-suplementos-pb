import { criarApp } from './app';

const porta = Number(process.env.PORT ?? 3000);
// Sem HOST, só este computador alcança o servidor. Na nuvem, HOST=0.0.0.0.
const host = process.env.HOST ?? '127.0.0.1';

criarApp().listen(porta, host, () => {
  console.info(`Servidor ligado na porta ${porta}`);
});
