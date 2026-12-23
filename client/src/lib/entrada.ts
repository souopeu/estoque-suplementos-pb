import { type SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type ErroDaApi, type Pessoa, SEM_ENTRADA, pedir } from './api';
import { ir } from './caminho';

type Estado = {
  /** `undefined` enquanto não se sabe; `null` quando ninguém entrou. */
  pessoa?: Pessoa | null;
  /** A entrada acabou no meio do uso. */
  venceu?: 'lendo' | 'gravando';
  /** Não deu nem para saber quem é. */
  erro?: string;
};

const semEntrada = (venceu: Estado['venceu']) => (agora: Estado): Estado => (agora.pessoa === null ? agora : { pessoa: null, venceu: agora.pessoa && venceu });

/** Quem está usando o sistema neste aparelho, e como entra e sai. */
export function useEntrada() {
  const [estado, setEstado] = useState<Estado>({});
  /** Muda a cada entrada e a cada saída. O que foi perguntado antes disso já não vale. */
  const vez = useRef(0);

  const conferir = useCallback(() => {
    const antes = vez.current;
    const responder = (novo: SetStateAction<Estado>) => vez.current === antes && setEstado(novo);
    pedir<Pessoa>('GET', '/eu').then(
      (pessoa) => responder({ pessoa }),
      ({ status, message }: ErroDaApi) =>
        // Se só faltou resposta, quem já está usando continua: cada gravação avisa por si.
        responder(status === 401 ? semEntrada('lendo') : (agora) => (agora.pessoa === undefined ? { erro: message } : agora)),
    );
  }, []);

  useEffect(() => {
    const perder = (aviso: Event) => setEstado(semEntrada((aviso as CustomEvent<boolean>).detail ? 'gravando' : 'lendo'));
    addEventListener(SEM_ENTRADA, perder);
    // Outra aba pode ter trocado a pessoa.
    addEventListener('focus', conferir);
    conferir();
    return () => {
      removeEventListener(SEM_ENTRADA, perder);
      removeEventListener('focus', conferir);
    };
  }, [conferir]);

  const entrar = (pessoa: Pessoa) => {
    vez.current++;
    setEstado({ pessoa });
  };

  async function sair() {
    await pedir('POST', '/sair');
    vez.current++;
    // Tira a tela antes de mudar o endereço, para ela não pedir nada em nome de quem saiu.
    flushSync(() => setEstado({ pessoa: null }));
    ir('/');
  }

  return { ...estado, conferir, entrar, sair };
}
