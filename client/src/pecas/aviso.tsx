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

/** A frase que veio do servidor: a primeira parte diz o que houve, e o resto, o que fazer. */
export function AvisoDeErro({ mensagem, botao }: { mensagem?: string; botao?: ReactNode }) {
  if (!mensagem) return null;
  const fim = mensagem.indexOf('. ') + 1 || mensagem.length;
  return (
    <Aviso tom="perigo" titulo={mensagem.slice(0, fim)} botao={botao}>
      {mensagem.slice(fim + 1)}
    </Aviso>
  );
}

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
