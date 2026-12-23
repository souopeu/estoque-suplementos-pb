import type { TestContext } from 'node:test';
import { ligar } from '../../server/tests/servidor.ts';

/** As telas com o servidor e o banco de verdade por trás. Liga antes do navegador, que lê daqui o endereço dele. */
export const sistema = await ligar();
process.env.API = sistema.site;
export const { abrir, cobertura, defeitosEmTodaLargura, percorrerComTab } = await import('./navegador.ts');

/** Uma tela nova, num aparelho em que a pessoa já entrou. */
export const abrirComo = (t: TestContext, { cookie }: { cookie: string }, caminho: string, largura?: number) => abrir(t, caminho, largura, undefined, cookie);
