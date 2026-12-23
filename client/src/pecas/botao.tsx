import type { ButtonHTMLAttributes } from 'react';
import './botao.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tipo?: 'principal' | 'contorno' | 'risco' | 'perigo';
  /** Da largura do bloco. Um por tela. */
  grande?: boolean;
  /** Passe sempre, sim ou não, em botão que grava: ele já guarda o lugar de "Gravando…" e não muda de tamanho. */
  gravando?: boolean;
  esperando?: string;
};

export function Botao({ tipo = 'principal', grande, gravando, esperando = 'Gravando…', onClick, children, ...resto }: Props) {
  return (
    <button
      type="button"
      {...resto}
      className={`botao ${tipo}${grande ? ' grande' : ''}`}
      // Com `disabled`, quem usa o teclado perderia o lugar. Assim o foco fica, e o outro toque não faz nada.
      aria-disabled={gravando || undefined}
      onClick={gravando ? (toque) => toque.preventDefault() : onClick}
    >
      <span>{children}</span>
      {gravando !== undefined && <span>{esperando}</span>}
    </button>
  );
}
