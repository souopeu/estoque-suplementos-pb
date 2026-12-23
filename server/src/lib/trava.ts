import { HttpError } from './erros';

const DEZ_MINUTOS = 10 * 60 * 1000;
const ERROS_JUNTOS = 10;
const ERROS_SOZINHO = 30;
const MAXIMO_EM_ANDAMENTO = 8;

// shortcut: a conta fica na memória e recomeça se o servidor reiniciar. Com mais de um servidor, passa para o banco.
const contas = new Map<string, { erros: number; ate: number }>();
let emAndamento = 0;

const errosDe = (chave: string) => {
  const conta = contas.get(chave);
  return conta && conta.ate > Date.now() ? conta.erros : 0;
};

function somar(chave: string, quanto: number): void {
  const erros = errosDe(chave) + quanto;
  // Volta para o fim da fila: os primeiros são sempre os que vencem antes.
  contas.delete(chave);
  contas.set(chave, { erros, ate: Date.now() + DEZ_MINUTOS });
}

function apagarVencidas(): void {
  for (const [chave, { ate }] of contas) {
    if (ate > Date.now()) return;
    contas.delete(chave);
  }
}

/** Quem tem IPv6 troca o fim do endereço quando quer: vale a rede, que é a metade da frente. */
const aparelhoDe = (ip: string) => (ip.includes('.') ? ip : ip.split('::')[0].split(':').slice(0, 4).join(':'));

/**
 * Roda uma tentativa de entrar, que devolve a pessoa ou nada.
 * Ela já conta como erro antes de começar: assim, muitas ao mesmo tempo não passam do limite.
 */
export async function comTrava<T>(ip: string, email: string, tentar: () => Promise<T | undefined>): Promise<T | undefined> {
  // Conferir senha é caro de propósito. Sem este teto, qualquer um deixaria a fila enorme.
  if (emAndamento >= MAXIMO_EM_ANDAMENTO) throw new HttpError(429, 'Muita gente entrando ao mesmo tempo. Tente de novo.');

  apagarVencidas();
  const aparelho = aparelhoDe(ip);
  const juntos = `${aparelho} ${email}`;
  if (errosDe(juntos) >= ERROS_JUNTOS || errosDe(aparelho) >= ERROS_SOZINHO || errosDe(email) >= ERROS_SOZINHO) {
    throw new HttpError(429, 'Muitas tentativas. Espere 10 minutos e tente de novo.');
  }
  for (const chave of [juntos, aparelho, email]) somar(chave, 1);

  emAndamento++;
  try {
    const pessoa = await tentar();
    if (pessoa) {
      contas.delete(juntos);
      contas.delete(email);
      // O aparelho só desconta esta: senão, quem tem uma conta erraria à vontade nas dos outros.
      somar(aparelho, -1);
    }
    return pessoa;
  } finally {
    emAndamento--;
  }
}
