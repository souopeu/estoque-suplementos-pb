import { type ScryptOptions, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// O que a OWASP recomenda para o scrypt: 32 MB e cerca de um décimo de segundo por senha.
const CUSTO: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const calcular = promisify<string, Buffer, number, ScryptOptions, Buffer>(scrypt);
const conta = (senha: string, sal: Buffer) => calcular(senha.normalize('NFKC'), sal, 32, CUSTO);

export async function embaralhar(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString('base64url')}.${(await conta(senha, sal)).toString('base64url')}`;
}

// E-mail desconhecido custa a mesma conta: pelo tempo da resposta não se descobre quem é da equipe.
const NINGUEM = `${'A'.repeat(22)}.${'A'.repeat(43)}`;

export async function confere(senha: string, guardada = NINGUEM): Promise<boolean> {
  const [sal, certa] = guardada.split('.').map((parte) => Buffer.from(parte, 'base64url'));
  return timingSafeEqual(await conta(senha, sal), certa);
}

const MINIMO = 8;
const LETRAS_DIFERENTES = 7;
// O que aparece todo ano entre as senhas mais usadas no Brasil, mais o que lembra a loja.
const OBVIAS = (
  'suplemento natura loja estoque paraiba senha password admin mudar trocar brasil deus jesus cristo familia flamengo corinthians palmeiras ' +
  'beatriz francisco gabriel guilherme gustavo henrique leonardo marcelo matheus'
).split(' ');
const SEGUIDAS = 'abcdefghijklmnopqrstuvwxyz qwertyuiop asdfghjkl zxcvbnm';

/** Diz o que está errado com a senha, ou nada se ela serve. */
export function problemaNaSenha(senha: string, { nome, email }: { nome: string; email: string }): string | undefined {
  if (senha.length < MINIMO) return `A senha precisa de ${MINIMO} letras ou mais.`;

  // Tira o que qualquer um tentaria primeiro. Se sobra pouca letra, era nome com ano ou time com número.
  const soLetras = (texto: string) => texto.normalize('NFKD').toLowerCase().replace(/[^a-z]/g, '');
  const conhecidas = [...OBVIAS, ...`${nome} ${email}`.split(/[\s@.]+/).map(soLetras)].filter((palavra) => palavra.length > 2);
  const resto = conhecidas.reduce((texto, palavra) => texto.replaceAll(palavra, ''), soLetras(senha));
  const diferentes = new Set(resto.split('').filter((_letra, i) => i < 2 || !SEGUIDAS.includes(resto.slice(i - 2, i + 1))));
  if (diferentes.size < LETRAS_DIFERENTES) return 'Fácil de adivinhar. Junte duas ou três palavras que não lembrem a loja nem a pessoa.';
}
