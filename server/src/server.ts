import { criarApp } from './app';

const porta = Number(process.env.PORT ?? 3000);

criarApp().listen(porta, () => {
  console.info(`Servidor ligado na porta ${porta}`);
});
