import type { Key, ReactNode } from 'react';
import './tabela.css';

const LINHAS_ESPERADAS = 5;

export type Coluna<T> = {
  titulo: string;
  valor: (linha: T) => ReactNode;
  /** Vai para a direita, com os algarismos alinhados. */
  numero?: boolean;
  /**
   * O lugar na lista do celular: à esquerda, o nome e o que vai abaixo dele; à direita, o valor e o segundo.
   * A coluna sem lugar some lá. Se nenhuma tem, a tabela continua tabela.
   */
  celular?: 'nome' | 'abaixo' | 'valor' | 'segundo';
  /** No celular não há título de coluna: "10" vira "10 na loja". */
  unidade?: string;
};

type Props<T> = {
  /** O nome da tabela, para o leitor de tela. */
  legenda: string;
  colunas: readonly Coluna<T>[];
  /** `undefined` enquanto não chegam. */
  linhas: readonly T[] | undefined;
  chave: (linha: T) => Key;
  /** O que falta ou o que fazer, numa frase. */
  vazio: string;
  escolhida?: Key;
  /** Com ele, a linha inteira aceita o mouse, e a primeira coluna vira o botão do teclado. */
  aoEscolher?: (linha: T) => void;
};

export function Tabela<T>({ legenda, colunas, linhas, chave, vazio, escolhida, aoEscolher }: Props<T>) {
  if (linhas?.length === 0) return <p className="vazio">{vazio}</p>;

  const celula = ({ titulo, numero, celular }: Coluna<T>, conteudo: ReactNode) => (
    <td key={titulo} className={numero ? 'numero' : undefined} data-celular={celular}>
      {conteudo}
    </td>
  );
  const linhaCheia = (linha: T) => {
    const atual = chave(linha) === escolhida;
    return (
      <tr key={chave(linha)} className={atual ? 'escolhida' : undefined} onClick={aoEscolher && (() => aoEscolher(linha))}>
        {colunas.map((coluna, i) =>
          celula(
            coluna,
            <>
              {i === 0 && aoEscolher ? (
                <button type="button" aria-current={atual || undefined}>
                  {coluna.valor(linha)}
                </button>
              ) : (
                coluna.valor(linha)
              )}
              {coluna.unidade && <span className="unidade"> {coluna.unidade}</span>}
            </>,
          ),
        )}
      </tr>
    );
  };

  return (
    <table className={`tabela${colunas.some(({ celular }) => celular) ? ' vira-lista' : ''}${aoEscolher ? ' escolhe' : ''}`} aria-busy={!linhas}>
      <caption className="so-leitor">{linhas ? legenda : `${legenda}, carregando`}</caption>
      <thead>
        <tr>
          {colunas.map(({ titulo, numero }) => (
            <th key={titulo} scope="col" className={numero ? 'numero' : undefined}>
              {titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas?.map(linhaCheia) ??
          Array.from({ length: LINHAS_ESPERADAS }, (_, i) => <tr key={i}>{colunas.map((coluna) => celula(coluna, <span className="carregando" />))}</tr>)}
      </tbody>
    </table>
  );
}
