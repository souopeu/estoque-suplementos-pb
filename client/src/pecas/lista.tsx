import type { Key, ReactNode } from 'react';
import './lista.css';

const LINHAS_ESPERADAS = 5;

type Props<T> = {
  /** `undefined` enquanto não chegam. */
  itens: readonly T[] | undefined;
  chave: (item: T) => Key;
  /** O que falta ou o que fazer, numa frase. */
  vazio: string;
  /** O nome da linha, num elemento só. Ocupa o que sobra. */
  children: (item: T) => ReactNode;
  /** Validade, quantidade, botão: um ao lado do outro no computador, empilhados no celular. */
  direita?: (item: T) => ReactNode;
};

export function Lista<T>({ itens, chave, vazio, children, direita }: Props<T>) {
  if (!itens) {
    return (
      <ul className="lista" aria-busy aria-label="Carregando">
        {Array.from({ length: LINHAS_ESPERADAS }, (_, i) => (
          <li key={i}>
            <span className="carregando" />
          </li>
        ))}
      </ul>
    );
  }
  if (!itens.length) return <p className="vazio">{vazio}</p>;
  return (
    <ul className="lista">
      {itens.map((item) => (
        <li key={chave(item)}>
          {children(item)}
          {direita && <div className="direita">{direita(item)}</div>}
        </li>
      ))}
    </ul>
  );
}
