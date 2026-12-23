import type { ReactNode } from 'react';
import './produto.css';

type Props = {
  nome: string;
  /** Completa o nome, em letra menor: "+ Vitamina K2". */
  detalhe?: string | null;
  /** A marca, ou o dia e quem fez. */
  abaixo: ReactNode;
  imagem?: string;
  /** Cor do rótulo, só para o fundo da foto. Vem do cadastro do produto. */
  cor?: string;
};

/** Foto, nome e uma linha embaixo, como o produto aparece em toda tabela e lista. */
export function Produto({ nome, detalhe, abaixo, imagem, cor }: Props) {
  return (
    <span className="produto">
      <span className="foto" style={{ backgroundColor: cor }}>
        {imagem && <img src={imagem} alt="" loading="lazy" />}
      </span>
      <span>
        <b>
          {nome} {detalhe && <small>{detalhe}</small>}
        </b>
        <small>{abaixo}</small>
      </span>
    </span>
  );
}
