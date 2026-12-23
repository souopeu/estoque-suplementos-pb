import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { embaralhar } from '../src/lib/senha';
import { bancoNovo } from './banco-novo';

export const SENHA = 'cajueiro no quintal';
const PRONTA = new Map<string, Promise<string>>();

/** O sistema de verdade, ligado num banco só deste arquivo de teste e entrando nele como "app". */
export async function ligar() {
  const { app: banco, endereco } = await bancoNovo();
  process.env.DATABASE_URL = endereco;
  // Só agora: ao ser carregado, o sistema já lê o endereço do banco.
  const { criarApp } = await import('../src/app.js');
  // Sem segurar o teste aberto: quem liga é o `before`, e o Node roda ali mesmo o `after` pedido dentro dele.
  const servidor = criarApp().listen(0, '127.0.0.1').unref();
  servidor.on('connection', (conexao) => conexao.unref());
  await once(servidor, 'listening');
  const site = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;

  async function pedir(metodo: string, rota: string, corpo?: unknown, cabecalhos: Record<string, string> = {}) {
    const resposta = await fetch(`${site}/api${rota}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    const cookie = resposta.headers.get('set-cookie')?.split(';')[0] ?? '';
    return { status: resposta.status, corpo: texto ? JSON.parse(texto) : null, cabecalhos: resposta.headers, cookie };
  }

  /** `aparelho` é o endereço de onde vem o pedido: cada um tem a própria conta de erros. */
  const entrar = (email: string, senha = SENHA, aparelho = '10.0.0.1') =>
    pedir('POST', '/entrar', { email, senha }, { 'X-Forwarded-For': aparelho });

  /** Uma pessoa que já escolheu a própria senha, com o cookie de quem acabou de entrar. */
  async function pessoa(nome: string, senha = SENHA) {
    if (!PRONTA.has(senha)) PRONTA.set(senha, embaralhar(senha));
    const email = `${nome.toLowerCase()}@exemplo.com`;
    const senhaHash = await PRONTA.get(senha)!;
    const { id } = await banco.usuario.create({ data: { nome, email, senhaHash, trocarSenha: false } });
    const { cookie } = await entrar(email, senha);
    return { id, email, cookie };
  }

  return { banco, site, pedir, entrar, pessoa };
}

export type Sistema = Awaited<ReturnType<typeof ligar>>;
