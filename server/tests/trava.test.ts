import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comTrava } from '../src/lib/trava';

const errar = (ip: string, email: string) => comTrava(ip, email, async () => undefined);
const acertar = (ip: string, email: string) => comTrava(ip, email, async () => 'entrou');
const TRAVADO = { status: 429 };

test('com IPv6, o aparelho é a rede dele: mudar o fim do endereço não zera a conta', async () => {
  for (let i = 1; i <= 30; i++) await errar(`2804:14d:5c3b:9a00::${i}`, `p${i}@exemplo.com`);

  await assert.rejects(acertar('2804:14d:5c3b:9a00:aaaa:bbbb:cccc:dddd', 'eu@exemplo.com'), TRAVADO);
  assert.equal(await acertar('2804:14d:5c3b:9a01::1', 'eu@exemplo.com'), 'entrou', 'a rede do lado ainda entra');
});

test('entrar na própria conta não apaga os erros do aparelho nas contas dos outros', async () => {
  const erros = async (de: number) => {
    for (let i = de; i < de + 15; i++) await errar('10.1.0.1', `a${i}@exemplo.com`);
  };

  await erros(0);
  await acertar('10.1.0.1', 'eu@exemplo.com');
  await erros(15);

  await assert.rejects(acertar('10.1.0.1', 'eu@exemplo.com'), TRAVADO);
});

test('com 8 tentativas em andamento, a próxima é recusada na hora', async () => {
  let soltar = () => {};
  const espera = new Promise<undefined>((pronto) => {
    soltar = () => pronto(undefined);
  });
  const presas = Array.from({ length: 8 }, (_, i) => comTrava(`10.2.0.${i}`, `q${i}@exemplo.com`, () => espera));

  await assert.rejects(acertar('10.2.1.1', 'eu@exemplo.com'), TRAVADO);
  soltar();
  await Promise.all(presas);

  assert.equal(await acertar('10.2.1.1', 'eu@exemplo.com'), 'entrou');
});
