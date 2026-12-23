import type { ReactNode } from 'react';
import './aviso.css';

type Props = {
  tom?: 'atencao' | 'perigo';
  /** O que houve, numa frase. */
  titulo: string;
  /** O que fazer. */
  children?: ReactNode;
  botao?: ReactNode;
};

export function Aviso({ tom, titulo, children, botao }: Props) {
  return (
    <div className={`aviso ${tom ?? ''}`}>
      <p role={tom ? 'alert' : 'status'}>
        <strong>{titulo}</strong> {children}
      </p>
      {botao}
    </div>
  );
}
