import { useCallback, useEffect, useRef, useState } from 'react';
import { useRecado } from '../pecas/recado';

const ESPERA = 20_000;
const SEM_RESPOSTA = 'O servidor não respondeu. Confira a internet e tente de novo.';
/** Avisa o sistema inteiro que a entrada não vale mais. `detail` diz se uma gravação se perdeu. */
export const SEM_ENTRADA = 'sem-entrada';

/** Quem está usando o sistema neste aparelho. */
export type Pessoa = { id: number; nome: string; trocarSenha: boolean };

/** A mensagem já é a frase que a pessoa lê. `campos` traz a de cada campo recusado. */
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    readonly campos: Record<string, string> = {},
  ) {
    super(mensagem);
  }
}

/** Fala com o servidor. Só falha com `ErroDaApi`. */
export async function pedir<T = void>(metodo: 'GET' | 'POST' | 'PUT', rota: string, corpo?: object): Promise<T> {
  const { resposta, dados } = await mandar(metodo, rota, corpo);
  if (resposta.ok) return dados;
  // Quem entra e quem confere se ainda está dentro tratam o 401 lá mesmo.
  if (resposta.status === 401 && !['/entrar', '/eu'].includes(rota)) dispatchEvent(new CustomEvent(SEM_ENTRADA, { detail: metodo !== 'GET' }));
  const campos = Object.entries<string[]>(dados.detalhes ?? {}).map(([campo, [frase]]) => [campo, frase]);
  throw new ErroDaApi(resposta.status, dados.erro, Object.fromEntries(campos));
}

async function mandar(metodo: string, rota: string, corpo?: object) {
  try {
    const resposta = await fetch(`/api${rota}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(ESPERA),
    });
    return { resposta, dados: resposta.status === 204 ? undefined : await resposta.json() };
  } catch {
    throw new ErroDaApi(0, SEM_RESPOSTA);
  }
}

/** Lê uma rota quando a tela abre. `dados` fica `undefined` até chegar. */
export function useDados<T>(rota: string) {
  const [{ dados, erro }, setEstado] = useState<{ dados?: T; erro?: string }>({});
  const ler = useCallback(() => {
    pedir<T>('GET', rota).then(
      (dados) => setEstado({ dados }),
      ({ message }: ErroDaApi) => setEstado((antes) => ({ ...antes, erro: message })),
    );
  }, [rota]);
  useEffect(ler, [ler]);
  /** Mostra na hora o que acabou de ser gravado, sem ler tudo de novo. */
  const mudar = (novo: (dados: T) => T) => setEstado(({ dados }) => ({ dados: dados && novo(dados) }));
  return { dados, erro, ler, mudar };
}

/** Uma gravação: diz se está gravando e o que deu errado. */
export function useEnvio(enviar: () => Promise<unknown>) {
  const [estado, setEstado] = useState<{ gravando: boolean; erro?: string; campos: Record<string, string> }>({ gravando: false, campos: {} });
  const recado = useRecado();
  const naTela = useRef(true);
  useEffect(() => {
    naTela.current = true;
    return () => void (naTela.current = false);
  }, []);

  function gravar() {
    setEstado({ gravando: true, campos: {} });
    enviar().then(
      () => setEstado({ gravando: false, campos: {} }),
      ({ message, campos }: ErroDaApi) => {
        // Quem fechou a janela antes da resposta também precisa saber.
        if (!naTela.current) recado(`Não gravou. ${message}`);
        setEstado({ gravando: false, campos, erro: Object.keys(campos).length ? undefined : message });
      },
    );
  }
  return { ...estado, gravar };
}
